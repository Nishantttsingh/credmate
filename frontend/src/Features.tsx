import { useEffect, useState, FormEvent } from "react";

async function api(path: string, method = "GET", body?: unknown) {
  const r = await fetch("/api/" + path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = r.status === 204 ? null : await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error ?? "Couldn't reach the server. Try again.");
  return data;
}
const field = (e: FormEvent<HTMLFormElement>, n: string) => String(new FormData(e.currentTarget).get(n));

type Go = (tab: string) => void;

function Heatmap({ activity, today }: { activity: Record<string, number>; today: string }) {
  const end = new Date(today + "T00:00:00Z");
  const days = Array.from({ length: 84 }, (_, i) => new Date(end.getTime() - (83 - i) * 864e5).toISOString().slice(0, 10));
  return <div className="card" data-tour="heatmap"><h3>Your last 12 weeks</h3>
    <div className="heat">{days.map(d => { const n = activity[d] ?? 0; return <i key={d} className={"l" + Math.min(n, 3)} title={`${d}: ${n} quest(s)`} />; })}</div>
    <small className="legend">None <i className="l0" /><i className="l1" /><i className="l2" /><i className="l3" /> 3 or more</small></div>;
}

export function Quest({ onWin, go }: { onWin: () => void; go: Go }) {
  const [d, setD] = useState<any>();
  const [msg, setMsg] = useState("");
  const load = () => api("quests").then(setD).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  if (!d) return <p>{msg || "Loading quests…"}</p>;
  const p = d.progress;
  async function pick(id: string, choice: number) {
    try { const r = await api(`quests/${id}/complete`, "POST", { choice }); setMsg(`Correct. +${r.xp} XP`); onWin(); load(); }
    catch (e) { setMsg((e as Error).message); }
  }
  return <>
    <div className="stats" data-tour="quests"><div className="card"><small>{p.level}</small><strong>{p.xp} XP</strong></div><div className="card"><small>Streak</small><strong>{p.streak} day(s)</strong></div>
      <div className="card"><small>Weekly challenge: {p.week}/3</small><progress max={3} value={p.week} /></div></div>
    <Heatmap activity={d.activity} today={d.today} />
    <h2>Today's quests</h2><p role="status">{msg}</p>
    {msg.startsWith("Correct") && <button className="glass" onClick={() => go("Goals")}>Next: set a goal</button>}
    <div className="cards">{d.items.map((c: any) => <article key={c.id} className={c.done ? "done" : ""}>
      <h3>{c.title}</h3><small>{c.kind}, {c.xp} XP{c.for_you ? ", picked for you" : ""}</small>
      {c.done ? <p>✓ Done for today</p> : <><p>{c.question}</p><div className="row">{c.options.map((o: string, i: number) => <button key={o} className="glass" onClick={() => pick(c.id, i)}>{o}</button>)}</div>
        <details><summary>Hint</summary>{c.hint}</details></>}
    </article>)}</div>
  </>;
}

function Ring({ value }: { value: number }) {
  return <svg className="ring" viewBox="0 0 40 40" role="img" aria-label={`${value}% complete`}><circle cx="20" cy="20" r="16" /><circle className="fill" cx="20" cy="20" r="16" pathLength="100" strokeDasharray={`${value} 100`} /><text x="20" y="23">{value}%</text></svg>;
}
const cheerText = (v: number) => v === 100 ? "Goal achieved. Well done." : v >= 75 ? "Almost there." : v >= 50 ? "Halfway milestone reached." : "Every step counts.";

export function Goals({ onWin, go, usage }: { onWin: () => void; go: Go; usage: number }) {
  const [list, setList] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const load = () => api("goals").then(setList).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  const add = (title: string) => api("goals", "POST", { title }).then(() => { setMsg(""); load(); }).catch(e => setMsg(e.message));
  const auto = Math.max(0, Math.min(100, Math.round(((62 - usage) / 32) * 100)));
  return <><h2>Your goals</h2>
    <div className="cards" data-tour="goals"><article><Ring value={auto} /><h3>Bring card usage to 30%</h3><p>{cheerText(auto)} Tracks your balance automatically.</p><button className="glass" onClick={() => go("My credit")}>Update balance</button></article>
      {list.map(g => <article key={g.id} className={g.progress === 100 ? "done" : ""}><Ring value={g.progress} /><h3>{g.title}</h3><p>{cheerText(g.progress)}</p>
        {g.progress < 100 && <button className="glass" onClick={() => api(`goals/${g.id}`, "PATCH", { progress: Math.min(g.progress + 25, 100) }).then(() => { if (g.progress >= 75) onWin(); load(); }).catch(e => setMsg(e.message))}>Log a milestone</button>}</article>)}</div>
    <div className="card"><h3>Add a goal</h3><div className="row">{["Pay every bill on time this month", "Review my credit report", "Check my statements weekly"].map(t => <button key={t} className="glass" onClick={() => add(t)}>{t}</button>)}</div>
      <form onSubmit={e => { e.preventDefault(); const f = e.currentTarget; add(field(e, "title")); f.reset(); }}><label>Your own goal <input name="title" required minLength={3} maxLength={100} /></label><button className="glass primary">Add goal</button></form><p role="alert">{msg}</p></div></>;
}

const scenarios = [["repay", "Repay card dues"], ["close", "Close a card"], ["miss", "Miss a payment"], ["apply", "Apply for a card"]];

export function Simulator({ go, outstanding }: { go: Go; outstanding: number }) {
  const [scenario, setScenario] = useState("repay");
  const [amount, setAmount] = useState(20000);
  const [r, setR] = useState<any>();
  const [msg, setMsg] = useState("");
  useEffect(() => {
    let live = true;
    api("simulate", "POST", { scenario, amount }).then(x => { if (live) { setR(x); setMsg(""); } }).catch(e => setMsg(e.message));
    return () => { live = false; };
  }, [scenario, amount, outstanding]);
  return <><h2>What if…</h2>
    <div className="row" data-tour="simulator">{scenarios.map(([k, label]) => <button key={k} className="glass" aria-pressed={scenario === k} onClick={() => setScenario(k)}>{label}</button>)}</div>
    {(scenario === "repay" || scenario === "close") && <label className="card slider">{scenario === "repay" ? "Amount repaid" : "Limit of the closed card"}: ₹{amount.toLocaleString("en-IN")}
      <input type="range" min="0" max="100000" step="1000" value={amount} onChange={e => setAmount(Number(e.target.value))} /></label>}
    <p role="alert">{msg}</p>
    {r && <div className="card" role="status">
      {[["Now", r.score_before, r.before], ["After", r.score_after, r.after]].map(([l, v, u]) => <div key={l} className="bar"><span>{l}</span><i style={{ width: `${(v - 300) / 6}%` }} /><b>{v}</b><small>{u ?? "–"}% used</small></div>)}
      <p>{r.note}</p><p>Alternative: {r.alternative}</p><small>Simulated estimate only. Real bureau scores may move differently.</small>
      <p><button className="glass primary" onClick={() => go("Quests")}>Practise this habit in a quest</button></p></div>}
  </>;
}
