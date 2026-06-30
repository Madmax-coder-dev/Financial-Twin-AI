from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import google.generativeai as genai
import asyncio

#from emergentintegrations.llm.chat import LlmChat, UserMessage
import google.generativeai as genai
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Auth config
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGO = os.environ['JWT_ALGORITHM']
JWT_EXPIRY = int(os.environ['JWT_EXPIRY_HOURS'])
GEMINI_API_KEY = os.environ['GEMINI_API_KEY']

app = FastAPI(title="Aura Wealth Copilot API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ============ MODELS ============
class RegisterIn(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class AuthOut(BaseModel):
    token: str
    user: Dict[str, Any]

class FinancialProfile(BaseModel):
    age: int = 28
    monthly_income: float = 0
    monthly_expenses: float = 0
    current_savings: float = 0
    current_investments: float = 0
    debts: float = 0
    monthly_sip: float = 0
    expected_return_pct: float = 12.0
    inflation_pct: float = 6.0
    salary_growth_pct: float = 8.0
    city: str = "Bengaluru"
    risk_appetite: str = "moderate"  # conservative | moderate | aggressive
    goal_year: int = 2035
    currency: str = "INR"

class ProfileUpdate(BaseModel):
    profile: FinancialProfile

class ScenarioParams(BaseModel):
    name: str
    description: Optional[str] = ""
    city_change: Optional[str] = None  # new city
    extra_monthly_expense: float = 0  # eg car EMI, rent diff
    one_time_expense: float = 0  # eg car down payment
    extra_monthly_sip: float = 0
    income_change_pct: float = 0  # +/- percent change
    years: int = 10

class ScenarioIn(BaseModel):
    params: ScenarioParams

class ChatIn(BaseModel):
    message: str
    session_id: Optional[str] = None

# ============ HELPERS ============
def hash_password(pwd: str) -> str:
    return bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode()

def verify_password(pwd: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pwd.encode(), hashed.encode())
    except Exception:
        return False

def make_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRY),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id = payload.get("sub")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ============ SIMULATION ENGINE ============
def simulate_wealth(profile: dict, years: int, extra_monthly_expense: float = 0,
                    one_time_expense: float = 0, extra_monthly_sip: float = 0,
                    income_change_pct: float = 0) -> Dict[str, Any]:
    """Monte-Carlo-lite deterministic projection with growth + inflation + SIP."""
    income = float(profile.get("monthly_income", 0)) * (1 + income_change_pct / 100.0)
    expenses = float(profile.get("monthly_expenses", 0)) + extra_monthly_expense
    savings = float(profile.get("current_savings", 0)) - one_time_expense
    investments = float(profile.get("current_investments", 0))
    sip = float(profile.get("monthly_sip", 0)) + extra_monthly_sip
    ret = float(profile.get("expected_return_pct", 12)) / 100.0
    infl = float(profile.get("inflation_pct", 6)) / 100.0
    growth = float(profile.get("salary_growth_pct", 8)) / 100.0
    debts = float(profile.get("debts", 0))

    timeline = []
    current_year = datetime.now(timezone.utc).year
    for y in range(years + 1):
        net_worth = savings + investments - debts
        timeline.append({
            "year": current_year + y,
            "savings": round(savings, 2),
            "investments": round(investments, 2),
            "debts": round(max(debts, 0), 2),
            "net_worth": round(net_worth, 2),
            "monthly_income": round(income, 2),
            "monthly_expenses": round(expenses, 2),
        })
        if y == years:
            break
        # annual update
        monthly_surplus = income - expenses - sip
        annual_surplus = monthly_surplus * 12
        savings += annual_surplus
        # investments grow + sip contribution
        investments = investments * (1 + ret) + sip * 12 * (1 + ret / 2)
        # income/expense grow
        income *= (1 + growth)
        expenses *= (1 + infl)
        # debt amortize 10% per year (rough)
        debts = max(0, debts * 0.9)

    final = timeline[-1]
    # risk score: based on emergency fund + savings/expense ratio + debt/income
    emergency_months = (final["savings"] / max(final["monthly_expenses"], 1)) if final["monthly_expenses"] else 0
    debt_to_income = (final["debts"] / max(final["monthly_income"] * 12, 1))
    risk_score = max(0, min(100, 60 + emergency_months * 2 - debt_to_income * 30))
    return {
        "timeline": timeline,
        "final_net_worth": final["net_worth"],
        "starting_net_worth": timeline[0]["net_worth"],
        "risk_score": round(risk_score, 1),
        "years": years,
    }

# ============ AUTH ROUTES ============
@api_router.post("/auth/register", response_model=AuthOut)
async def register(data: RegisterIn):
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": data.email.lower(),
        "name": data.name,
        "password_hash": hash_password(data.password),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "profile": FinancialProfile().dict(),
    }
    await db.users.insert_one(user_doc)
    user_clean = {k: v for k, v in user_doc.items() if k not in ("_id", "password_hash")}
    return AuthOut(token=make_token(user_id), user=user_clean)

@api_router.post("/auth/login", response_model=AuthOut)
async def login(data: LoginIn):
    user = await db.users.find_one({"email": data.email.lower()})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    user_clean = {k: v for k, v in user.items() if k not in ("_id", "password_hash")}
    return AuthOut(token=make_token(user["id"]), user=user_clean)

@api_router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user

# ============ PROFILE ROUTES ============
@api_router.put("/profile")
async def update_profile(data: ProfileUpdate, user=Depends(get_current_user)):
    await db.users.update_one({"id": user["id"]}, {"$set": {"profile": data.profile.dict()}})
    return {"ok": True, "profile": data.profile.dict()}

@api_router.get("/profile")
async def get_profile(user=Depends(get_current_user)):
    return user.get("profile", FinancialProfile().dict())

# ============ FORECAST / DASHBOARD ============
@api_router.get("/forecast")
async def forecast(user=Depends(get_current_user)):
    profile = user.get("profile", FinancialProfile().dict())
    years = max(1, int(profile.get("goal_year", 2035)) - datetime.now(timezone.utc).year)
    baseline = simulate_wealth(profile, years)
    return {"baseline": baseline, "profile": profile}

# ============ SCENARIOS ============
@api_router.post("/scenarios")
async def create_scenario(data: ScenarioIn, user=Depends(get_current_user)):
    profile = user.get("profile", FinancialProfile().dict())
    p = data.params
    baseline = simulate_wealth(profile, p.years)
    scenario = simulate_wealth(
        profile,
        p.years,
        extra_monthly_expense=p.extra_monthly_expense,
        one_time_expense=p.one_time_expense,
        extra_monthly_sip=p.extra_monthly_sip,
        income_change_pct=p.income_change_pct,
    )
    delta = scenario["final_net_worth"] - baseline["final_net_worth"]
    scen_doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "name": p.name,
        "description": p.description,
        "params": p.dict(),
        "result": {
            "baseline": baseline,
            "scenario": scenario,
            "delta_net_worth": round(delta, 2),
            "verdict": "positive" if delta >= 0 else "negative",
        },
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.scenarios.insert_one(scen_doc.copy())
    return {k: v for k, v in scen_doc.items() if k != "_id"}

@api_router.get("/scenarios")
async def list_scenarios(user=Depends(get_current_user)):
    items = await db.scenarios.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return items

@api_router.delete("/scenarios/{scenario_id}")
async def delete_scenario(scenario_id: str, user=Depends(get_current_user)):
    await db.scenarios.delete_one({"id": scenario_id, "user_id": user["id"]})
    return {"ok": True}

# ============ AI COPILOT ============
def build_system_prompt(profile: dict) -> str:
    return f"""You are Aura, a sophisticated AI financial copilot helping an Indian user plan their wealth.
You have full context of the user's financial digital twin:

- Age: {profile.get('age')}
- City: {profile.get('city')}
- Monthly Income: ₹{profile.get('monthly_income'):,.0f}
- Monthly Expenses: ₹{profile.get('monthly_expenses'):,.0f}
- Current Savings: ₹{profile.get('current_savings'):,.0f}
- Current Investments: ₹{profile.get('current_investments'):,.0f}
- Monthly SIP: ₹{profile.get('monthly_sip'):,.0f}
- Debts: ₹{profile.get('debts'):,.0f}
- Expected Return: {profile.get('expected_return_pct')}% p.a.
- Inflation assumption: {profile.get('inflation_pct')}%
- Salary growth: {profile.get('salary_growth_pct')}%
- Risk appetite: {profile.get('risk_appetite')}
- Goal Year: {profile.get('goal_year')}

When the user asks "what-if" questions (move city, buy car, invest more), reason concretely using their data.
Use Indian rupees (₹) with lakhs/crores when convenient. Be concise, premium-tone, like a private wealth manager.
Always end with one actionable suggestion. Never claim certainty about markets. Use 2-3 paragraphs max.
"""

@api_router.post("/copilot/chat")
async def copilot_chat(data: ChatIn, user=Depends(get_current_user)):
    profile = user.get("profile", FinancialProfile().dict())
    session_id = data.session_id or str(uuid.uuid4())

    # store user message
    await db.messages.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "session_id": session_id,
        "role": "user",
        "content": data.message,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    

    try:
        genai.configure(api_key=GEMINI_API_KEY)

        for m in genai.list_models():
            print(m.name)

        model = genai.GenerativeModel(
            model_name="gemini-2.5-flash",
            system_instruction=build_system_prompt(profile)
        )

        response = model.generate_content(data.message)

        reply_text = response.text

    except Exception as e:
        logging.exception("Gemini error")
        raise HTTPException(
            status_code=500,
            detail=f"Gemini error: {str(e)}"
        )

    await db.messages.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "session_id": session_id,
        "role": "assistant",
        "content": reply_text,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"session_id": session_id, "reply": reply_text}

@api_router.get("/copilot/history")
async def chat_history(user=Depends(get_current_user)):
    msgs = await db.messages.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return msgs

# ============ INSIGHTS ============
@api_router.get("/insights")
async def insights(user=Depends(get_current_user)):
    profile = user.get("profile", FinancialProfile().dict())
    years = max(1, int(profile.get("goal_year", 2035)) - datetime.now(timezone.utc).year)
    sim = simulate_wealth(profile, years)
    final = sim["timeline"][-1]
    items = []
    income = profile.get("monthly_income", 0)
    expenses = profile.get("monthly_expenses", 0)
    sip = profile.get("monthly_sip", 0)
    savings_rate = ((income - expenses) / income * 100) if income > 0 else 0
    if savings_rate < 20:
        items.append({"type": "warning", "title": "Low savings rate",
                      "body": f"You're saving only {savings_rate:.0f}% of income. Aim for 30%+."})
    else:
        items.append({"type": "success", "title": "Healthy savings rate",
                      "body": f"You're saving {savings_rate:.0f}% of income — keep it up."})
    if sip < income * 0.15 and income > 0:
        items.append({"type": "info", "title": "Boost your SIP",
                      "body": f"Increasing SIP to ₹{int(income*0.2):,} could grow your wealth significantly."})
    if profile.get("debts", 0) > income * 24:
        items.append({"type": "warning", "title": "High debt load",
                      "body": "Your debt is over 2 years of income. Consider accelerated repayment."})
    items.append({"type": "info", "title": f"Projected {profile.get('goal_year')}",
                  "body": f"At current pace, your net worth could reach ₹{final['net_worth']:,.0f}."})
    return {"insights": items, "risk_score": sim["risk_score"]}

# ============ APP SETUP ============
app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
