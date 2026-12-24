# CredMate: architecture and interview guide

    React+TS (App, Features) -> /api (Flask: app.py) -> engine.py, features.py (pure)
                                         |
    PostgreSQL: users 1-* accounts 1-* payments; users 1-* inquiries, completions, goals

## Components
| Component / APIs / tables | How it works | Why, and rejected option | Cost and next step |
|---|---|---|---|
| Dashboard: GET /dashboard; users, accounts, payments, inquiries | summarise() derives facts, factors() labels them | Computed on read, so never stale. Storing them was rejected | O(accounts+payments+inquiries), 4 queries. Filter by date in SQL, paginate |
| Balance edit: PATCH /accounts/:id | Strict integer and range check, scoped to user | Server recalculates; browser maths is not trusted | O(1). Add auth and audit log |
| Recommendations: engine.py | Each rule returns advice or nothing; sorted by fixed priority | Explainable and testable; an LLM deciding was rejected | O(r log r). Move thresholds to config |
| Quest: /quests; completions | Server checks answer; primary key (user, challenge, date) allows XP once a day | DB constraint is race-safe; check-then-insert is not | O(n). Daily rotating content |
| Simulator: POST /simulate | Changes a copy of the numbers, writes nothing | No score prediction: bureau formulas are proprietary | O(1) |
| Goals: /goals; goals | Manual progress, 0-100, enforced by API and CHECK | Automatic tracking needs balance history | Index user_id as data grows |
| Buddy: POST /chat | SVG + CSS; keyword answers | Works offline; no animation library needed | O(keywords). LLM behind same endpoint |

Indexes: primary keys, unique(account_id, due_on), accounts(user_id), inquiries(user_id, made_on).
Priorities: late 100, usage 90 (>50%) or 70 (>30%), inquiries 60 (3+ in 6 months). These are product judgements.

## Likely questions
1. **Why PostgreSQL?** Relational data, constraints and safe concurrent writes.
2. **Why no ORM?** Explicit queries for a small schema. Cost: manual mapping, no migrations.
3. **Two XP requests at once?** One insert wins; ON CONFLICT DO NOTHING returns 0 rows for the other, giving 409.
4. **SQL injection?** Values are passed as query parameters.
5. **How are streaks computed?** Distinct completion dates in IST, counted back from today or yesterday.
6. **Is this a CIBIL score?** No. It is a simulated value: the stored 712 plus 1.2 points per point of card usage below 62%.
7. **What is weak?** No login or rate limiting; current_summary() reuses the dashboard handler and opens a second connection (extract a service function); new connection per request (add a pool).
8. **How would you scale?** Stateless API replicas, connection pool, gunicorn, caching static content.
9. **AI integration?** There is no LLM yet. It would only explain rule output, with the key held on the server and this fallback kept.

## Five-minute demo
Overview and top recommendation (1 min), edit balance (30 s), factors (30 s), one quest and XP (1 min), simulator (1 min), goal and Buddy (1 min).

## Limitations and future work
Single demo user; fixed IST timezone; the same six challenges repeat daily; no LLM; chat is keyword matching; only card balances are editable; no repayment calendar, reminders, monthly summary or full activity history; Buddy does not roam; Recharts and Framer Motion not used.

## Simulated score and heatmap
`features.score()` is computed on read from the saved balance, so it persists without a new table. Quests and manual goals do not move it, so clicking cannot inflate it. The 1.2 weight and the missed-payment (-70) and application (-8) effects are illustrative assumptions, not bureau rules. The heatmap counts real completion rows per day.
