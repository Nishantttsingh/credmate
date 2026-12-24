from datetime import date, timedelta
import features as f
T = date(2026, 12, 22)
S = dict(utilisation=62.0, card_balance=62000, card_limit=100000, late_payments=1, inquiries=3, history_months=26, has_mix=True)

def test_streak():
    assert f.streak([T, T, T - timedelta(1)], T) == 2
    assert f.streak([T - timedelta(1)], T) == 1
    assert f.streak([T - timedelta(2)], T) == 0

def test_xp_and_level():
    done = [dict(challenge_id=i, done_on=T, xp=30) for i in ("util", "missed", "emi")]
    p = f.progress(done, T)
    assert (p["xp"], p["level"]) == (90, "Credit Builder") and "All rounder" in p["badges"]

def test_simulator():
    assert f.simulate(S, "repay", 32000)["after"] == 30.0
    assert f.simulate(S, "close", 100000)["after"] is None
    assert f.simulate(S, "miss", 0)["late"] == 2

def test_five_factors():
    assert [x["ok"] for x in f.factors(S)] == [False, False, False, True, False]
