import { useEffect, useState, FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type Mood = "idle" | "listening" | "thinking" | "responding" | "confused" | "happy";
const fur = "#c9854a", dark = "#8a5530", light = "#fbe8cc", ink = "#2e2a27";
const mouths: Record<Mood, string> = { idle: "M54 65Q60 70 66 65", listening: "M55 66Q60 69 65 66", thinking: "M55 67L65 66",
  responding: "M53 64Q60 76 67 64Z", confused: "M54 68Q58 63 61 67T67 66", happy: "M50 63Q60 80 70 63Z" };

export function Squirrel({ mood, point }: { mood: Mood; point?: "left" | "right" | "wave" }) {
  const still = useReducedMotion();
  const loop = (duration: number, repeatDelay = 0) => ({ duration, repeat: Infinity, repeatDelay });
  const open = mood === "responding" || mood === "happy";
  return <motion.svg viewBox="0 0 120 120" width="108" height="108" aria-hidden="true"
    animate={still ? {} : { y: mood === "happy" ? [0, -16, 0] : [0, -3, 0] }} transition={loop(mood === "happy" ? 0.55 : 3)}>
    <motion.g style={{ originX: 0.2, originY: 0.9 }} animate={still ? {} : { rotate: mood === "thinking" ? -12 : [0, 7, -3, 0] }} transition={mood === "thinking" ? {} : loop(1.6, 2.5)}>
      <path d="M76 100C118 104 126 56 104 36C90 22 74 32 82 44C90 38 102 50 96 64C91 77 74 74 70 86Z" fill={dark} />
    </motion.g>
    <ellipse cx="60" cy="90" rx="27" ry="24" fill={fur} /><ellipse cx="60" cy="94" rx="17" ry="17" fill={light} />
    <ellipse cx="45" cy="112" rx="11" ry="6" fill={dark} /><ellipse cx="75" cy="112" rx="11" ry="6" fill={dark} />
    <motion.g style={{ originX: 0.5, originY: 1 }} animate={{ rotate: mood === "confused" ? 14 : mood === "listening" ? -7 : 0, y: mood === "responding" && !still ? [0, 3, 0] : 0 }} transition={{ duration: 0.45 }}>
      <motion.g animate={{ y: mood === "listening" ? -4 : 0 }}><path d="M34 34L34 8L54 24ZM86 34L86 8L66 24Z" fill={fur} /><path d="M38 28L38 16L48 24ZM82 28L82 16L72 24Z" fill={light} /></motion.g>
      <ellipse cx="60" cy="49" rx="32" ry="29" fill={fur} /><ellipse cx="60" cy="63" rx="20" ry="13" fill={light} />
      <motion.g style={{ originY: 0.5 }} animate={still ? {} : { scaleY: [1, 0.1, 1] }} transition={loop(0.22, 3.6)}>
        {[46, 74].map(x => <g key={x}><ellipse cx={x} cy="45" rx="8" ry="10" fill="#fff" />
          <motion.circle r="5" fill={ink} animate={{ cx: x, cy: mood === "thinking" ? 40 : 46 }} initial={false} />
          <circle cx={x + 2} cy={mood === "thinking" ? 38 : 43} r="1.8" fill="#fff" /></g>)}
      </motion.g>
      {mood === "confused" && <path d="M38 31L53 34M69 29L82 25" stroke={ink} strokeWidth="3" strokeLinecap="round" />}
      <ellipse cx="60" cy="58" rx="5" ry="3.5" fill={ink} />
      <path d={mouths[mood]} fill={open ? "#7a2f2a" : "none"} stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="35" cy="60" r="5" fill="#e9967a" opacity=".6" /><circle cx="85" cy="60" r="5" fill="#e9967a" opacity=".6" />
    </motion.g>
    <motion.g animate={{ y: mood === "happy" ? -14 : 0, scale: mood === "happy" ? 1.15 : 1 }}>
      <circle cx="60" cy="90" r="11" fill="#f2c14e" stroke="#b98519" strokeWidth="2.5" /><text x="60" y="95" textAnchor="middle" fontSize="14" fontWeight="700" fill="#7a550c">₹</text>
    </motion.g>
    <circle cx="47" cy="90" r="6" fill={dark} /><circle cx="73" cy="90" r="6" fill={dark} />
    {point && <motion.g style={{ originX: point === "left" ? 1 : 0, originY: 0.5 }} animate={still ? {} : { rotate: point === "wave" ? [-35, -65, -35] : [0, point === "left" ? 8 : -8, 0] }} transition={loop(0.9)}>
      <path d={point === "left" ? "M40 82L6 70" : "M80 82L114 70"} stroke={dark} strokeWidth="10" strokeLinecap="round" /></motion.g>}
  </motion.svg>;
}

export function beep(notes: number[]) {
  try {
    const ctx = new AudioContext();
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + i * 0.09;
      o.frequency.value = f; g.gain.setValueAtTime(0.06, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + 0.16);
    });
    setTimeout(() => ctx.close(), 800);
  } catch { /* sound is optional */ }
}
export const readMute = () => { try { return localStorage.getItem("mute") === "1"; } catch { return false; } };

export function Buddy({ tab, high, cheer }: { tab: string; high: boolean; cheer: number }) {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState<{ me: boolean; text: string }[]>([]);
  const [mood, setMood] = useState<Mood>("idle");
  const [text, setText] = useState("");
  const [mute, setMute] = useState(readMute);
  const [next, setNext] = useState(["How is my usage?", "What affects my score?", "How do I build credit?"]);
  const play = (n: number[]) => { if (!mute) beep(n); };
  function toggleMute() { setMute(!mute); try { localStorage.setItem("mute", mute ? "0" : "1"); } catch { /* not saved */ } }
  useEffect(() => { if (cheer) { setMood("happy"); play([523, 659, 784]); } }, [cheer]);
  useEffect(() => {
    if (!["happy", "responding", "confused"].includes(mood)) return;
    const t = setTimeout(() => setMood("idle"), 2800); return () => clearTimeout(t);
  }, [mood]);
  const tips: Record<string, string> = { Home: "Hi, I'm your Credit Buddy. Ready to start?", Overview: high ? "Your card usage looks a little high. Ask me about it." : "Your card usage looks fine today.",
    Quest: "Ready for today's money workout?", Simulator: "Try a what-if before you decide.", Goals: "One small goal is a good start." };
  async function send(q: string) {
    if (!q.trim() || mood === "thinking") return;
    setText(""); setMood("thinking"); setLog(l => [...l, { me: true, text: q }]);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: q }) });
      const d = await r.json(); if (!r.ok) throw new Error();
      setLog(l => [...l, { me: false, text: d.reply }]); setNext(d.followups); play([440, 550]); setMood(d.matched ? "responding" : "confused");
    } catch { setLog(l => [...l, { me: false, text: "I couldn't reach the server. Try again." }]); setMood("confused"); }
  }
  return <aside>
    {open && <motion.div className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <h3>Credit Buddy <button className="mini" onClick={toggleMute} aria-pressed={mute}>{mute ? "Unmute" : "Mute"}</button></h3><p>{tips[tab]}</p>
      <div className="log" aria-live="polite">{log.map((m, i) => <p key={i} className={m.me ? "me" : ""}>{m.text}</p>)}</div>
      <div className="row">{next.map(q => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); send(text); }}>
        <input value={text} aria-label="Ask Credit Buddy" placeholder="Type a question" onChange={e => { setText(e.target.value); setMood(e.target.value ? "listening" : "idle"); }} /><button>Ask</button></form>
    </motion.div>}
    <button className="buddy" onClick={() => { setOpen(!open); setMood("happy"); play([660, 880]); }} aria-label={open ? "Minimise Credit Buddy" : "Open Credit Buddy"}><Squirrel mood={mood} /></button>
  </aside>;
}
