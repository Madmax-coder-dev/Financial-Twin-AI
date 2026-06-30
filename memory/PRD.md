# PRD – Aura Wealth Copilot

## Vision
Industry-grade mobile app combining a **Financial Digital Twin** with an **AI Copilot**. Indian users (₹/INR) model their income, expenses, savings, investments and goals, then simulate any life decision (move city, buy car, change career, boost SIP) and chat with an AI wealth manager that knows their full picture.

## Tech Stack
- Backend: FastAPI + MongoDB + JWT auth (bcrypt) + emergentintegrations (Claude Sonnet 4.5)
- Frontend: Expo Router (file-based), React Native, react-native-gifted-charts, expo-linear-gradient, expo-blur

## Key Features (v1)
1. **Auth** – Email/password register, login, JWT (7-day expiry)
2. **Onboarding** – 4-step wizard captures age, city, income, expenses, savings, investments, SIP, debts, risk, goal year.
3. **Dashboard** – Net worth today vs projected (e.g. 2035), wealth-projection chart, risk score, actionable insights.
4. **Scenarios Lab** – Preset what-ifs (Move to Mumbai, Buy Car, Boost SIP, Career Switch) + custom builder; baseline vs scenario chart; delta net worth verdict.
5. **AI Copilot Chat** – Natural-language Q&A powered by Claude Sonnet 4.5; system prompt includes user's full financial twin so answers are personalised; persistent history.
6. **Profile** – View/edit financial data, sign out.

## Design
"Glass / Luxe DARK" — deep slate (#09090B) + emerald (#10B981). Cinematic hero gradients, glass tab bar, large display numbers.

## Backend Endpoints (`/api`)
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET /profile`, `PUT /profile`
- `GET /forecast` – baseline timeline + risk
- `POST /scenarios`, `GET /scenarios`, `DELETE /scenarios/{id}`
- `POST /copilot/chat`, `GET /copilot/history`
- `GET /insights`

## Differentiators
- AI knows your exact financial twin (system prompt embeds profile)
- Side-by-side baseline vs scenario chart
- INR-native (Cr/L formatting)
