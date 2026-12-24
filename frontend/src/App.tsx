import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { Quest, Simulator, Goals } from "./Features";
import { Buddy } from "./Buddy";
import { Tour, seenTour } from "./Tour";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const tabs = ["Home", "My credit", "Quests", "Goals", "Simulator"];

function useCount(target: number) {
  const [n, setN] = useState(target); const from = useRef(target);
  useEffect(() => {
    const start = from.current, t0 = performance.now(); let id = 0;
    const tick = (t: number) => { const k = Math.min((t - t0) / 700, 1); from.current = Math.round(start + (target - start) * k); setN(from.current); if (k < 1) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [target]);
  return n;
}

function App() {
  const [data, setData] = useState<any>();
  const [error, setError] = useState("");
  const [tab, setTab] = useState("Home");
  const [cheer, setCheer] = useState(0);
  const last = useRef<number>();
  const [touring, setTouring] = useState(() => !seenTour());
  const score = useCount(data?.score.value ?? 300);
  const win = () => setCheer(c => c + 1);
  async function load() {
    try {
      const r = await fetch("/api/dashboard"); if (!r.ok) throw new Error();
      const d = await r.json();
      if (last.current !== undefined && d.score.value > last.current) win();
      last.current = d.score.value; setData(d); setError("");
    } catch { setError("Couldn't load your profile. Check that the API is running."); }
  }
  useEffect(() => { load(); }, []);
  const go = (t: string) => { setTab(t); window.scrollTo(0, 0); };
  async function save(id: number, value: string) {
    const r = await fetch(`/api/accounts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ balance: value === "" ? null : Number(value) }) });
    if (r.ok) load(); else setError("Enter the balance in whole rupees.");
  }
  if (!data) return <main><p className="card">{error || "Loading your journey…"}</p></main>;
  const s = data.summary, used = s.utilisation ?? 0, sc = data.score;
  const next = data.recommendations[0];
  return <main>
    <header><h1>CredMate</h1><nav>{tabs.map(n => <button key={n} aria-current={tab === n} onClick={() => go(n)}>{n}</button>)}</nav><button className="glass" onClick={() => setTouring(true)}>Take the tour</button></header>
    {error && <p role="alert" className="card">{error}</p>}
    <div className="page" key={tab}>
    {tab === "Home" && <>
      <div className="hero"><h2>Build better credit. One habit at a time.</h2>
        <p>Understand your credit health, complete daily challenges and take control of your credit journey with Credit Buddy, your companion.</p>
        <button className="glass primary" onClick={() => go("My credit")}>Start my credit journey</button>
        <button className="glass" onClick={() => go("Simulator")}>Try a what-if</button>
        <small>Small money decisions today can build a healthier credit future.</small></div>
      <ol className="journey">{[["Understand", "See what shapes your score", "My credit"], ["Take action", "Finish today's quests", "Quests"], ["Set goals", "Track your milestones", "Goals"], ["Experiment", "Test a decision safely", "Simulator"]].map(([t, d, to]) =>
        <li key={t}><button className="card" onClick={() => go(to)}><strong>{t}</strong><small>{d}</small></button></li>)}</ol>
    </>}
    {tab === "My credit" && <>
      <section className="card next"><div><h2>Next best step</h2><p>{next ? `${next.title}: ${next.action}` : "Keep your streak going with a quest."}</p></div>
        <button className="glass primary" onClick={() => go("Quests")}>Go to quests</button></section>
      <div className="grid top">
        <section className="card gauge" data-tour="score"><h2>Practice score</h2>
          <svg viewBox="0 0 200 112" role="img" aria-label={`Simulated score ${sc.value}`}><path d="M16 100A84 84 0 0 1 184 100" pathLength="100" /><path className="fill" d="M16 100A84 84 0 0 1 184 100" pathLength="100" strokeDasharray={`${(score - 300) / 6} 100`} /><text x="100" y="92">{score}</text></svg>
          <p className={sc.change < 0 ? "down" : "up"}>{sc.change > 0 ? `▲ ${sc.change} points` : sc.change < 0 ? `▼ ${-sc.change} points` : "Starting point"}</p>
          <small>{sc.reason} Simulated for learning, not a CIBIL or bureau score.</small></section>
        <section className="card"><h2>Card limit in use: {s.utilisation ?? "–"}%</h2>
          <div className="ruler"><i style={{ width: `${Math.min(used, 100)}%` }} /><b title="30% guideline" /></div>
          <small>The mark shows the 30% guideline. Outstanding {inr(s.outstanding)}, {s.active_accounts} accounts, {s.late_payments} late payment(s), {s.inquiries} enquiries.</small>
          {data.cards.map((c: any) => <form key={c.id} onSubmit={e => { e.preventDefault(); save(c.id, String(new FormData(e.currentTarget).get("balance"))); }}>
            <label>Card balance (₹) <input name="balance" type="number" min="0" step="1" required defaultValue={c.balance} /></label><button className="glass primary">Save balance</button></form>)}</section>
      </div>
      <div className="grid">
        <section><h2>What to work on</h2>{data.recommendations.map((r: any) => <article key={r.title}><h3>{r.title}</h3><p>{r.problem}. {r.action}</p><details><summary>Why, and the trade-off</summary><p>{r.reason} {r.tradeoff}</p></details></article>)}</section>
        <section className="card"><h2>Your five factors</h2>{data.factors.map((x: any) => <details key={x.name}><summary>{x.name}<span className={"tag " + (x.ok ? "ok" : "")}>{x.ok ? "On track" : "Needs work"}</span></summary><p>{x.status}. {x.why} {x.risk} {x.action}</p></details>)}</section>
      </div></>}
    {tab === "Quests" && <Quest onWin={win} go={go} />}
    {tab === "Goals" && <Goals onWin={win} go={go} usage={used} />}
    {tab === "Simulator" && <Simulator go={go} outstanding={s.card_balance} />}
    </div>
    {touring && <Tour go={go} onDone={() => setTouring(false)} />}
    {!touring && <Buddy tab={tab === "Quests" ? "Quest" : tab === "My credit" ? "Overview" : tab} high={used > 30} cheer={cheer} />}
  </main>;
}
createRoot(document.getElementById("root")!).render(<App />);
