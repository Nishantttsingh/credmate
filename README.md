# 🐿️ CredMate

**Build better credit. One habit at a time.**

A gamified credit-health web app for Indian users, with an animated guide called Credit Buddy.

`React + TypeScript` · `Flask` · `PostgreSQL` · `Framer Motion` · `Gemini (optional)`

> Educational prototype with sample data. It does not connect to CIBIL or any bureau, and its score is simulated.

## The problem
Many people see a credit score but don't know why it is what it is, or what to do next. CredMate turns that into a loop: **understand → act → track → experiment**.

## How it can help you improve your credit habits
| Habit that matters | What CredMate does |
|---|---|
| Paying on time | Flags late payments first and suggests autopay or reminders |
| Keeping card usage low | Shows usage against a 30% guideline and the amount to repay |
| Applying only when needed | Flags 3 or more enquiries in 6 months |
| Learning the basics | Daily quests, XP, streaks and Credit Buddy |
| Thinking before acting | What-if simulator with alternatives |

No score increase is guaranteed. Real scores are calculated by the bureaus using their own methods.

## Features
- **Dashboard:** simulated score, card usage, five credit factors and prioritised recommendations
- **Quests:** six daily quests (Learn, Practice, Apply), XP, levels, streaks, badges, weekly target and a 12-week heatmap
- **Goals:** progress rings, milestones and an automatic card-usage goal
- **Simulator:** repay, close a card, miss a payment or apply, with before and after comparison
- **Credit Buddy:** animated squirrel with built-in answers, optional AI and sound with mute
- **Guided tour:** Buddy moves between features and spotlights each one

## Guided tour with Credit Buddy

| 1. Welcome | 2. Practice score |
|---|---|
| ![Welcome](screenshots/tour-1.png) | ![Practice score](screenshots/tour-2.png) |
| **3. Daily quests** | **4. Activity heatmap** |
| ![Daily quests](screenshots/tour-3.png) | ![Heatmap](screenshots/tour-4.png) |
| **5. Goals** | **6. What-if simulator** |
| ![Goals](screenshots/tour-5.png) | ![Simulator](screenshots/tour-6.png) |
| **7. Ask Credit Buddy** | **8. Ready to start** |
| ![Chat](screenshots/tour-7.png) | ![Ready](screenshots/tour-8.png) |

## Architecture
```mermaid
flowchart LR
  U([User]) --> R[React + TypeScript]
  R -->|REST / JSON| S[security.py<br/>limits and headers]
  S --> A[Flask API<br/>app.py]
  A --> E[engine.py and features.py<br/>business rules]
  A --> D[(PostgreSQL)]
  A --> AI[ai.py]
  AI -.->|redacted question| G[Gemini API]
```

## User journey
```mermaid
flowchart LR
  H[Discover] --> C[Understand my credit] --> Q[Complete quests] --> G[Set goals] --> S[Simulate] --> C
```

## Business logic
- **Recommendations** are fixed rules, sorted by priority: late payments (100), card usage (90 above 50%, else 70 above 30%), enquiries (60).
- **Simulated score** = `712 + (62 - card usage %) × 1.2`, kept between 300 and 900. These weights are illustrative.
- **XP** is validated by the server and awarded once per quest per day.
- **AI** explains in plain language. It does not calculate or change anything.

## Database
```mermaid
erDiagram
  users ||--o{ accounts : has
  accounts ||--o{ payments : has
  users ||--o{ inquiries : has
  users ||--o{ completions : earns
  users ||--o{ goals : sets
```

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard` | Profile, score, factors, recommendations |
| PATCH | `/api/accounts/:id` | Update card balance |
| GET | `/api/quests` | Quests, progress, activity |
| POST | `/api/quests/:id/complete` | Submit an answer |
| POST | `/api/simulate` | Run a what-if |
| GET, POST | `/api/goals` | List or add goals |
| PATCH | `/api/goals/:id` | Update progress |
| POST | `/api/chat` | Ask Credit Buddy |

## Security
- Parameterised SQL queries and server-side validation
- API keys only in environment variables
- Emails and phone, card, PAN and Aadhaar-style numbers masked before reaching the AI
- The AI has no database access; prompt-injection risk is reduced, not removed
- Rate limits (10 chats and 60 other writes per minute per IP), 4 KB request limit, 20 goals maximum
- Content Security Policy and anti-framing headers

**Not production ready:** there is no login, so all visitors share one demo user.

## Run locally
Needs Python 3.10+, Node 20+ and PostgreSQL. Create a UTF-8 database, then:

```bash
cd backend
python -m venv .venv          # activate it
pip install -r requirements.txt
# set DATABASE_URL; optionally GEMINI_API_KEY
flask --app app seed          # warning: resets all data
flask --app app run
```
```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

## Tests
`cd backend && python -m pytest`. Covers rules, streaks, XP, simulator, API validation and security. Set `TEST_DATABASE_URL` to a throwaway database to include the database tests.

## Roadmap
Login, real reminders and a repayment calendar, more quests, shared rate limiting, database migrations.
