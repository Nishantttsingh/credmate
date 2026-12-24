import os
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
import psycopg
from psycopg.rows import dict_row
from flask import Flask, jsonify, request
from engine import summarise, recommend
import features as f
import ai
import security

app = Flask(__name__, static_folder="../frontend/dist", static_url_path="")  # built React app

@app.get("/")
def home():
    return app.send_static_file("index.html")
security.install(app)
USER_ID = 1  # single demo user; no auth yet

def now():
    return datetime.now(ZoneInfo("Asia/Kolkata")).date()

def current_summary():
    return dashboard().get_json()["summary"]

def body():
    b = request.get_json(silent=True)
    return b if isinstance(b, dict) else {}

def bad(message, code=400):
    return jsonify(error=message), code

def db():
    url = os.environ.get("DATABASE_URL", "postgresql:///credmate")
    return psycopg.connect(url, row_factory=dict_row)

@app.cli.command("seed")
def seed():
    with db() as c:
        c.execute((Path(__file__).parent / "schema.sql").read_text())

@app.get("/api/dashboard")
def dashboard():
    today = now()
    with db() as c:
        q = lambda sql: c.execute(sql, (USER_ID,)).fetchall()
        user = q("SELECT name, sample_score FROM users WHERE id=%s")[0]
        accounts = q("SELECT * FROM accounts WHERE user_id=%s ORDER BY id")
        payments = q("SELECT p.* FROM payments p JOIN accounts a ON a.id=p.account_id WHERE a.user_id=%s")
        inquiries = [r["made_on"] for r in q("SELECT made_on FROM inquiries WHERE user_id=%s")]
    summary = summarise(accounts, payments, inquiries, today)
    cards = [{k: a[k] for k in ("id", "name", "balance", "credit_limit")} for a in accounts if a["kind"] == "card"]
    return jsonify(user=user, summary=summary, cards=cards, recommendations=recommend(summary), factors=f.factors(summary), score=f.score(user["sample_score"], summary["utilisation"]), is_sample=True)

@app.patch("/api/accounts/<int:account_id>")
def update_balance(account_id):
    body = request.get_json(silent=True)
    value = body.get("balance") if isinstance(body, dict) else None
    if type(value) is not int or not 0 <= value <= 10_000_000:
        return jsonify(error="Balance must be a whole number from 0 to 1,00,00,000."), 400
    with db() as c:
        cur = c.execute("UPDATE accounts SET balance=%s WHERE id=%s AND user_id=%s", (value, account_id, USER_ID))
        if not cur.rowcount:
            return jsonify(error="Account not found."), 404
    return "", 204

@app.get("/api/quests")
def quests():
    with db() as c:
        done = c.execute("SELECT * FROM completions WHERE user_id=%s ORDER BY done_on DESC", (USER_ID,)).fetchall()
    ids = {r["challenge_id"] for r in done if r["done_on"] == now()}
    activity = {}
    for r in done:
        key = r["done_on"].isoformat()
        activity[key] = activity.get(key, 0) + 1
    wanted = {r["title"] for r in recommend(current_summary())}
    items = [dict({k: v for k, v in ch.items() if k != "answer"}, id=i, done=i in ids, for_you=ch["tag"] in wanted)
             for i, ch in f.CHALLENGES.items()]
    items.sort(key=lambda x: (x["done"], not x["for_you"]))
    return jsonify(items=items, activity=activity, today=now().isoformat(), progress=f.progress(done, now()))

@app.post("/api/quests/<cid>/complete")
def complete(cid):
    ch = f.CHALLENGES.get(cid)
    if not ch:
        return bad("Challenge not found.", 404)
    choice = body().get("choice")
    if type(choice) is not int or choice != ch["answer"]:
        return bad("Not quite. " + ch["hint"])
    with db() as c:
        cur = c.execute("INSERT INTO completions VALUES(%s,%s,%s,%s) ON CONFLICT DO NOTHING", (USER_ID, cid, now(), ch["xp"]))
    return (jsonify(xp=ch["xp"]), 201) if cur.rowcount else bad("XP already claimed.", 409)

@app.post("/api/simulate")
def simulate():
    b = body()
    scenario, amount = b.get("scenario"), b.get("amount", 0)
    if scenario not in ("repay", "close", "miss", "apply") or type(amount) is not int or not 0 <= amount <= 10_000_000:
        return bad("Pick a scenario and a whole rupee amount.")
    return jsonify(f.simulate(current_summary(), scenario, amount))

@app.route("/api/goals", methods=["GET", "POST"])
def goals():
    with db() as c:
        if request.method == "POST":
            title = str(body().get("title", "")).strip()
            if not 3 <= len(title) <= 100:
                return bad("Use 3 to 100 characters.")
            if c.execute("SELECT count(*) AS n FROM goals WHERE user_id=%s", (USER_ID,)).fetchone()["n"] >= 20:
                return bad("You can keep up to 20 goals.")
            c.execute("INSERT INTO goals(user_id,title,created_on) VALUES(%s,%s,%s)", (USER_ID, title, now()))
        rows = c.execute("SELECT id,title,progress,to_char(created_on,'DD Mon YYYY') AS created FROM goals WHERE user_id=%s ORDER BY id", (USER_ID,)).fetchall()
    return jsonify(rows)

@app.patch("/api/goals/<int:goal_id>")
def update_goal(goal_id):
    value = body().get("progress")
    if type(value) is not int or not 0 <= value <= 100:
        return bad("Progress is 0 to 100.")
    with db() as c:
        cur = c.execute("UPDATE goals SET progress=%s WHERE id=%s AND user_id=%s", (value, goal_id, USER_ID))
    return ("", 204) if cur.rowcount else bad("Goal not found.", 404)

@app.post("/api/chat")
def chat():
    text = str(body().get("message", "")).strip()[:300]
    if not text:
        return bad("Type a question.")
    summary = current_summary()
    facts = dict(summary=summary, advice=[r["title"] + ": " + r["action"] for r in recommend(summary)])
    smart = ai.ask(text, facts)
    reply = smart or f.answer(text, summary)
    return jsonify(reply=reply, matched=reply != f.FALLBACK, followups=f.followups(text), source="ai" if smart else "builtin")
