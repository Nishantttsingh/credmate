"""Pure business rules: no Flask, no database, so they are easy to test."""
from datetime import timedelta

TARGET = 30  # common utilisation guideline, not a bureau formula

def summarise(accounts, payments, inquiries, today):
    cards = [a for a in accounts if a["kind"] == "card"]
    limit = sum(a["credit_limit"] for a in cards)
    used = sum(a["balance"] for a in cards)
    year_ago, half_year_ago = today - timedelta(365), today - timedelta(182)
    late = [p for p in payments if year_ago <= p["due_on"] < today
            and (p["paid_on"] is None or p["paid_on"] > p["due_on"])]
    return {
        "utilisation": round(100 * used / limit, 1) if limit else None,
        "card_balance": used, "card_limit": limit,
        "outstanding": sum(a["balance"] for a in accounts),
        "active_accounts": len(accounts),
        "late_payments": len(late),
        "inquiries": sum(d >= half_year_ago for d in inquiries),
        "history_months": max(((today - a["opened_on"]).days // 30 for a in accounts), default=0),
        "has_mix": len({a["secured"] for a in accounts}) == 2,
    }

def late_rule(s):
    if s["late_payments"]:
        return dict(title="Pay every due on time", priority=100,
            problem=f'{s["late_payments"]} late payment(s) in the last 12 months',
            action="Set up autopay, or a reminder 3 days before each due date.",
            reason="Repayment record is central to lenders' view of you.",
            tradeoff="Autopay needs enough balance in your bank account.", review_days=30)

def utilisation_rule(s):
    u = s["utilisation"]
    if u is not None and u > TARGET:
        pay = s["card_balance"] - s["card_limit"] * TARGET // 100
        return dict(title="Bring card usage down", priority=90 if u > 50 else 70,
            problem=f"You are using {u}% of your card limit",
            action=f"Pay down ₹{pay:,} to reach {TARGET}%, split over 3 months if needed.",
            reason="High usage can signal dependence on credit.",
            tradeoff="Keep enough cash aside for emergencies.", review_days=30)

def inquiry_rule(s):
    if s["inquiries"] >= 3:
        return dict(title="Pause new applications", priority=60,
            problem=f'{s["inquiries"]} credit inquiries in 6 months',
            action="Avoid new applications unless you truly need credit.",
            reason="Many applications close together can look risky.",
            tradeoff="You may have to delay a card or loan.", review_days=90)

RULES = [late_rule, utilisation_rule, inquiry_rule]  # add a rule = add a function

def recommend(summary):
    found = filter(None, (rule(summary) for rule in RULES))
    return sorted(found, key=lambda r: -r["priority"])
