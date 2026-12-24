"""Factor breakdown, quests, simulator and assistant answers (pure functions)."""
from datetime import timedelta
from engine import TARGET

def factors(s):
    u = s["utilisation"]
    rows = [
     ("Payment history", not s["late_payments"], f'{s["late_payments"]} late in 12 months', "Shows lenders whether you repay on time.", "Late payments can stay on your report.", "Use autopay or reminders."),
     ("Credit utilisation", u is None or u <= TARGET, "No card" if u is None else f"{u}% used", "Share of your card limit in use.", "High use can look like dependence on credit.", "Repay before the statement date."),
     ("Credit history length", s["history_months"] >= 36, f'{s["history_months"]} months', "A longer record gives lenders more to judge.", "A short record is harder to assess.", "Keep old, affordable accounts open."),
     ("Credit mix", s["has_mix"], "Secured and unsecured" if s["has_mix"] else "One type", "The kinds of credit you handle.", "Only unsecured debt may be viewed cautiously.", "Never borrow just to improve the mix."),
     ("Recent inquiries", s["inquiries"] < 3, f'{s["inquiries"]} in 6 months', "Lender checks made when you apply.", "Many close together can look risky.", "Apply only when you need to.")]
    return [dict(name=n, ok=ok, status=st, why=w, risk=r, action=a) for n, ok, st, w, r, a in rows]

def q(kind, tag, title, question, options, answer, hint):
    return dict(kind=kind, tag=tag, title=title, question=question, options=options, answer=answer, hint=hint, xp=30)

CHALLENGES = {
 "util": q("Learn", "Bring card usage down", "Card utilisation", "Limit ₹1,00,000, balance ₹40,000. Utilisation?", ["4%", "40%", "60%"], 1, "Balance divided by limit."),
 "secured": q("Learn", "", "Secured or unsecured", "Which loan is usually secured?", ["Home loan", "Personal loan"], 0, "Which one has collateral?"),
 "missed": q("Practice", "Pay every due on time", "Missed payments", "You can't pay a card bill in full. Best first step?", ["Skip it", "Pay what you can, at least the minimum, by the due date", "Take a new card"], 1, "Protect the due date. Interest still applies."),
 "inquiry": q("Practice", "Pause new applications", "Hard inquiries", "Which creates a hard inquiry?", ["Checking your own report", "Applying for a loan"], 1, "Think about who is asking."),
 "emi": q("Apply", "Pay every due on time", "Review due dates", "Check your next EMI and card due dates, then confirm.", ["I checked them"], 0, "Look at your statements."),
 "plan": q("Apply", "Bring card usage down", "Repayment plan", "Write a monthly repayment amount you can afford, then confirm.", ["I wrote my plan"], 0, "Keep emergency cash aside."),
}

def streak(days, today):
    days, d, n = set(days), today, 0
    if d not in days:
        d -= timedelta(1)  # today can still be completed
    while d in days:
        n, d = n + 1, d - timedelta(1)
    return n

LEVELS = [(0, "Credit Beginner"), (60, "Credit Explorer"), (90, "Credit Builder"), (120, "Credit Strategist"), (180, "Credit Master")]

def progress(done, today):
    xp = sum(r["xp"] for r in done)
    run = streak([r["done_on"] for r in done], today)
    week = sum(r["done_on"] >= today - timedelta(today.weekday()) for r in done)
    kinds = {CHALLENGES[r["challenge_id"]]["kind"] for r in done}
    badges = [n for n, ok in [("First step", done), ("3-day streak", run >= 3), ("All rounder", len(kinds) == 3)] if ok]
    return dict(xp=xp, level=[n for t, n in LEVELS if xp >= t][-1], streak=run, week=min(week, 3), badges=badges)

def simulate(s, scenario, amount, start=712):
    used, limit = s["card_balance"], s["card_limit"]
    after_used, after_limit = used, limit
    if scenario == "repay":
        after_used = max(used - amount, 0)
        note, alt = "Less of your limit is in use. Cash on hand also falls.", "If that strains your budget, repay in monthly parts."
    elif scenario == "close":
        after_limit = max(limit - amount, 0)
        note, alt = "Your total limit shrinks, so utilisation can rise. An old account's history matters too.", "Keep it open if its fees are affordable."
    elif scenario == "miss":
        note, alt = "A missed payment adds charges and can be reported to bureaus.", "Pay at least the minimum on time and talk to the lender."
    else:
        note, alt = "An application usually adds a hard inquiry.", "Apply only if you need the credit."
    pct = lambda a, b: round(100 * a / b, 1) if b else None
    now_score = score(start, pct(used, limit))["value"]
    later = score(start, pct(after_used, after_limit))["value"] - {"miss": 70, "apply": 8}.get(scenario, 0)
    return dict(score_before=now_score, score_after=max(300, later), before=pct(used, limit), after=pct(after_used, after_limit), note=note, alternative=alt,
                late=s["late_payments"] + (scenario == "miss"), inquiries=s["inquiries"] + (scenario == "apply"))

BASE_USAGE = 62.0  # card usage in the seeded starting profile

def score(start, usage):
    value = start if usage is None else max(300, min(900, start + round((BASE_USAGE - usage) * 1.2)))
    change = value - start
    reason = "Lower card usage than your starting point." if change > 0 else "Higher card usage than your starting point." if change < 0 else "Change your card balance to see this move."
    return dict(value=value, change=change, reason=reason)

KB = [
 ("cibil|bureau", "India has four credit bureaus: TransUnion CIBIL, Experian, Equifax and CRIF High Mark. CIBIL scores run from 300 to 900.", "How do I check my report?"),
 ("report|check", "You can get a free full credit report once a year from each bureau. Check names, accounts and dues, and dispute errors with the bureau. Checking your own report does not lower your score.", "What is a hard enquiry?"),
 ("factor|affect|score", "The main factors are payment history, card usage, age of credit, credit mix and recent enquiries. Payments usually matter most.", "How do I improve a low score?"),
 ("improve|poor|low|bad", "Clear overdue amounts first, then pay every due on time and lower card balances. Recovery takes months, not days.", "Does a late payment stay for long?"),
 ("scratch|build|first|no history|new to", "Start with one card, perhaps a secured card against a fixed deposit. Use a little and pay the full bill every month.", "What affects my score?"),
 ("utili|usage|limit", "Usage is your card balance divided by your limit. Around 30% or less is a common guideline.", "Should I ask for a higher limit?"),
 ("higher|increase", "A higher limit can lower usage if spending stays the same. The request may add an enquiry.", "What is a hard enquiry?"),
 ("late|miss|payment|overdue", "Late payments can stay on your report for years. Pay as soon as you can, then set autopay.", "What is the minimum due?"),
 ("minimum", "Paying the minimum due by the date avoids a late mark, but interest still builds on the rest.", "How should I manage my card?"),
 ("card|manage", "Spend within your budget, pay the full bill on time and avoid cash withdrawals, which are costly.", "What is card usage?"),
 ("emi|loan|repay", "An EMI is a fixed monthly loan payment. Keep total EMIs affordable and compare total interest.", "Should I prepay a loan?"),
 ("prepay|foreclos", "Prepaying can save interest. Check charges and keep an emergency fund first.", "What is credit mix?"),
 ("enquir|inquir|apply|hard", "A hard enquiry happens when a lender checks you for an application. Many in a short time can look risky.", "Does checking my own report count?"),
 ("mix|secured", "Credit mix is secured loans, like a home loan, and unsecured credit, like cards. Never borrow only to improve it.", "Why does credit age matter?"),
 ("age|history|old|close", "Older accounts give a longer record. Closing an old card also cuts your total limit.", "What is card usage?"),
 ("myth|income|salary|debit", "Common myths: salary directly sets your score, checking it lowers it, and debit card use builds it. None are true.", "How do I build credit?"),
 ("settle", "A settled account means the lender accepted less than owed. It is viewed less favourably than a closed one.", "How do I improve a low score?"),
 ("habit|healthy|tip", "Automate payments, review statements monthly, keep usage low and apply for credit only when needed.", "What are common myths?")]
FALLBACK = "I can help with credit scores, reports, cards, EMIs and credit habits. Could you ask it another way?"

def lookup(text):
    words = text.lower()
    best = max(KB, key=lambda e: sum(len(k) for k in e[0].split("|") if k in words))
    return best if any(k in words for k in best[0].split("|")) else None

def answer(text, s):
    hit = lookup(text)
    if not hit:
        return FALLBACK
    mine = f' Yours is {s["utilisation"]}%.' if hit[0].startswith("utili") else ""
    return hit[1] + mine

def followups(text):
    hit = lookup(text)
    return [hit[2]] if hit else ["What affects my score?", "How do I build credit?"]
