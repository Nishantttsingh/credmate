from datetime import date
from engine import summarise, recommend

T = date(2026, 12, 22)
def card(balance):
    return dict(kind="card", secured=False, credit_limit=100000, balance=balance, opened_on=date(2025, 1, 1))

def test_utilisation_and_paydown():
    s = summarise([card(62000)], [], [], T)
    assert s["utilisation"] == 62.0
    assert "₹32,000" in recommend(s)[0]["action"]

def test_exactly_target_is_fine():
    assert recommend(summarise([card(30000)], [], [], T)) == []

def test_no_cards():
    assert summarise([], [], [], T)["utilisation"] is None

def test_late_payment_ranks_first():
    late = [dict(due_on=date(2026, 10, 1), paid_on=None)]
    r = recommend(summarise([card(90000)], late, [T, T, T], T))
    assert [x["priority"] for x in r] == [100, 90, 60]
