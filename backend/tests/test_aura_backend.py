"""Aura Wealth Copilot - Backend Test Suite (pytest)"""
import os
import uuid
import requests
import pytest

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://scenario-forecast.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def new_user():
    """Register a fresh user and return token + profile."""
    email = f"TEST_{uuid.uuid4().hex[:8]}@aura.com"
    payload = {"email": email, "password": "Test@1234", "name": "Test Aura"}
    r = requests.post(f"{API}/auth/register", json=payload, timeout=30)
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and "user" in data
    assert data["user"]["email"] == email.lower()
    assert "_id" not in data["user"] and "password_hash" not in data["user"]
    return {"email": email, "password": "Test@1234", "token": data["token"], "user": data["user"]}


@pytest.fixture(scope="session")
def auth_headers(new_user):
    return {"Authorization": f"Bearer {new_user['token']}", "Content-Type": "application/json"}


# ===================== AUTH =====================
class TestAuth:
    def test_register_duplicate_rejected(self, new_user):
        r = requests.post(f"{API}/auth/register", json={
            "email": new_user["email"], "password": "Test@1234", "name": "Dup"
        }, timeout=30)
        assert r.status_code == 400

    def test_login_success(self, new_user):
        r = requests.post(f"{API}/auth/login", json={
            "email": new_user["email"], "password": new_user["password"]
        }, timeout=30)
        assert r.status_code == 200
        body = r.json()
        assert "token" in body and "user" in body
        assert "_id" not in body["user"]

    def test_login_wrong_password(self, new_user):
        r = requests.post(f"{API}/auth/login", json={
            "email": new_user["email"], "password": "wrong"
        }, timeout=30)
        assert r.status_code == 401

    def test_me_with_token(self, auth_headers, new_user):
        r = requests.get(f"{API}/auth/me", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        body = r.json()
        assert body["email"] == new_user["email"].lower()
        assert "_id" not in body

    def test_me_without_token(self):
        r = requests.get(f"{API}/auth/me", timeout=30)
        assert r.status_code in (401, 403)

    def test_me_invalid_token(self):
        r = requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer bogus.token.here"}, timeout=30)
        assert r.status_code == 401


# ===================== PROFILE =====================
PROFILE_PAYLOAD = {
    "profile": {
        "age": 30, "monthly_income": 150000, "monthly_expenses": 60000,
        "current_savings": 500000, "current_investments": 800000, "debts": 200000,
        "monthly_sip": 25000, "expected_return_pct": 12.0, "inflation_pct": 6.0,
        "salary_growth_pct": 8.0, "city": "Bengaluru", "risk_appetite": "moderate",
        "goal_year": 2035, "currency": "INR"
    }
}


class TestProfile:
    def test_update_profile(self, auth_headers):
        r = requests.put(f"{API}/profile", json=PROFILE_PAYLOAD, headers=auth_headers, timeout=30)
        assert r.status_code == 200
        body = r.json()
        assert body["ok"] is True
        assert body["profile"]["monthly_income"] == 150000

    def test_get_profile_after_update(self, auth_headers):
        r = requests.get(f"{API}/profile", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        body = r.json()
        assert body["monthly_income"] == 150000
        assert body["city"] == "Bengaluru"

    def test_profile_requires_auth(self):
        r = requests.get(f"{API}/profile", timeout=30)
        assert r.status_code in (401, 403)


# ===================== FORECAST / INSIGHTS =====================
class TestForecast:
    def test_forecast_returns_timeline(self, auth_headers):
        r = requests.get(f"{API}/forecast", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        body = r.json()
        assert "baseline" in body and "profile" in body
        tl = body["baseline"]["timeline"]
        assert isinstance(tl, list) and len(tl) >= 2
        assert "net_worth" in tl[0] and "year" in tl[0]
        assert "risk_score" in body["baseline"]

    def test_insights(self, auth_headers):
        r = requests.get(f"{API}/insights", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        body = r.json()
        assert "insights" in body and "risk_score" in body
        assert isinstance(body["insights"], list) and len(body["insights"]) >= 1
        for ins in body["insights"]:
            assert ins["type"] in ("warning", "success", "info")
            assert "title" in ins and "body" in ins


# ===================== SCENARIOS =====================
class TestScenarios:
    scenario_id = None

    def test_create_scenario(self, auth_headers):
        payload = {"params": {
            "name": "TEST_Move to Mumbai", "description": "test",
            "city_change": "Mumbai", "extra_monthly_expense": 30000,
            "one_time_expense": 100000, "extra_monthly_sip": 5000,
            "income_change_pct": 15, "years": 10
        }}
        r = requests.post(f"{API}/scenarios", json=payload, headers=auth_headers, timeout=30)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["name"] == "TEST_Move to Mumbai"
        assert "result" in body
        assert "baseline" in body["result"] and "scenario" in body["result"]
        assert body["result"]["verdict"] in ("positive", "negative")
        assert "delta_net_worth" in body["result"]
        assert "_id" not in body
        TestScenarios.scenario_id = body["id"]

    def test_list_scenarios(self, auth_headers):
        r = requests.get(f"{API}/scenarios", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list) and len(items) >= 1
        assert all("_id" not in i for i in items)
        assert any(i["id"] == TestScenarios.scenario_id for i in items)

    def test_delete_scenario(self, auth_headers):
        sid = TestScenarios.scenario_id
        assert sid, "no scenario id captured"
        r = requests.delete(f"{API}/scenarios/{sid}", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        # verify gone
        r2 = requests.get(f"{API}/scenarios", headers=auth_headers, timeout=30)
        assert not any(i["id"] == sid for i in r2.json())

    def test_scenarios_requires_auth(self):
        r = requests.get(f"{API}/scenarios", timeout=30)
        assert r.status_code in (401, 403)


# ===================== COPILOT (LLM) =====================
class TestCopilot:
    def test_chat_with_llm(self, auth_headers):
        r = requests.post(f"{API}/copilot/chat",
                          json={"message": "In one short sentence, what is my biggest financial risk?"},
                          headers=auth_headers, timeout=90)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "session_id" in body and "reply" in body
        assert isinstance(body["reply"], str) and len(body["reply"]) > 5

    def test_history(self, auth_headers):
        r = requests.get(f"{API}/copilot/history", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        msgs = r.json()
        assert isinstance(msgs, list) and len(msgs) >= 2
        roles = {m["role"] for m in msgs}
        assert "user" in roles and "assistant" in roles
        assert all("_id" not in m for m in msgs)

    def test_copilot_requires_auth(self):
        r = requests.post(f"{API}/copilot/chat", json={"message": "hi"}, timeout=30)
        assert r.status_code in (401, 403)
