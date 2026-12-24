import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Squirrel, Mood, beep, readMute } from "./Buddy";

const steps: { tab: string; target?: string; mood: Mood; title: string; text: string }[] = [
  { tab: "Home", mood: "happy", title: "Hi, I'm Credit Buddy", text: "Come with me. I'll show you around in under a minute." },
  { tab: "My credit", target: "score", mood: "responding", title: "Your practice score", text: "A simulated score for learning, not a bureau score. It moves with your card balance." },
  { tab: "Quests", target: "quests", mood: "happy", title: "Daily quests", text: "Answer quests below to earn XP and keep your streak alive." },
  { tab: "Quests", target: "heatmap", mood: "listening", title: "Your consistency", text: "Each square is a day. Darker means more quests done." },
  { tab: "Goals", target: "goals", mood: "responding", title: "Goals", text: "Pick a goal and log milestones as you go." },
  { tab: "Simulator", target: "simulator", mood: "thinking", title: "What-if simulator", text: "Choose a decision here and see its likely effect before you make it." },
  { tab: "Home", mood: "listening", title: "Ask me anything basic", text: "After the tour I wait in this corner. Tap me to ask about cards, EMIs or reports." },
  { tab: "Home", mood: "happy", title: "You're ready", text: "Start with today's quest. Small habits add up." },
];
export const seenTour = () => { try { return localStorage.getItem("toured") === "1"; } catch { return false; } };

type Box = { x: number; y: number; w: number; h: number };
type Layout = { x: number; y: number; hole?: Box; point: "left" | "right" | "wave" };
const clamp = (n: number, max: number) => Math.max(8, Math.min(n, max - 8));

function place(el: Element | null, gw: number, gh: number, last: boolean, corner: boolean): Layout {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  if (!el) return corner ? { x: vw - gw - 8, y: vh - gh - 8, point: "wave" } : { x: (vw - gw) / 2, y: clamp((vh - gh) / 2, vh - gh), point: last ? "wave" : "wave" };
  const r = el.getBoundingClientRect(), p = 8;
  const hole = { x: r.left - p, y: r.top - p, w: r.width + p * 2, h: r.height + p * 2 };
  const side = clamp(r.top, vh - gh), mid = clamp(r.left + r.width / 2 - gw / 2, vw - gw);
  if (vw - r.right >= gw + 24) return { x: r.right + 20, y: side, hole, point: "left" };
  if (r.left >= gw + 24) return { x: r.left - gw - 20, y: side, hole, point: "right" };
  if (vh - r.bottom >= gh + 20) return { x: mid, y: r.bottom + 14, hole, point: "wave" };
  const y = vh - gh - 8;  // dock at the bottom and trim the spotlight so it is never covered
  hole.h = Math.max(0, Math.min(hole.h, y - 8 - hole.y));
  return { x: vw - gw - 8, y, hole, point: "wave" };
}

export function Tour({ go, onDone }: { go: (t: string) => void; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [pos, setPos] = useState<Layout>();
  const guide = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const step = steps[i], last = i === steps.length - 1;
  const [mute, setMute] = useState(readMute);
  const play = (notes: number[]) => { if (!mute) beep(notes); };
  function toggleMute() { setMute(!mute); try { localStorage.setItem("mute", mute ? "0" : "1"); } catch { /* not saved */ } }
  function finish() { try { localStorage.setItem("toured", "1"); } catch { /* shows again next visit */ } go("Home"); onDone(); }

  useLayoutEffect(() => {
    go(step.tab); document.body.classList.add("touring");
    let scrolled = false;
    const update = () => {
      const g = guide.current; if (!g) return;
      const el = step.target ? document.querySelector(`[data-tour="${step.target}"]`) : null;
      if (step.target && !el) return;  // still loading
      if (el && !scrolled) { scrolled = true; window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 16 }); }
      const next = place(el, g.offsetWidth, g.offsetHeight, last, i === steps.length - 2);
      setPos(old => JSON.stringify(old) === JSON.stringify(next) ? old : next);
    };
    update();
    const timer = setInterval(update, 150);  // follows loading, scrolling and resizing
    window.addEventListener("resize", update);
    return () => { clearInterval(timer); window.removeEventListener("resize", update); document.body.classList.remove("touring"); };
  }, [i]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") finish(); };
    window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc);
  }, []);

  return <div className="tour">
    {pos?.hole ? <div className="hole" style={{ left: pos.hole.x, top: pos.hole.y, width: pos.hole.w, height: pos.hole.h }} /> : <div className="shade" />}
    <motion.div ref={guide} className="guide" role="dialog" aria-label="Guided tour" initial={{ x: window.innerWidth, y: window.innerHeight }}
      animate={pos ? { x: pos.x, y: pos.y } : {}} transition={still ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 15 }}>
      <div className="bubble" aria-live="polite"><h3>{step.title} <button className="mini" onClick={toggleMute}>{mute ? "Unmute" : "Mute"}</button></h3><p>{step.text}</p><small>{i + 1} of {steps.length}</small>
        <div className="row">
          {!last && <button onClick={finish}>Skip</button>}
          {i > 0 && <button onClick={() => { play([520, 390]); setI(i - 1); }}>Back</button>}
          <button className="glass primary" autoFocus onClick={() => { if (last) { play([523, 659, 784, 1047]); finish(); } else { play([520, 780]); setI(i + 1); } }}>{last ? "Finish" : "Next"}</button>
        </div></div>
      <motion.div key={i} animate={still ? {} : { y: [0, 0, -22, 0] }} transition={{ duration: 1, times: [0, 0.5, 0.75, 1] }}>
        <Squirrel mood={step.mood} point={pos?.point} /></motion.div>
    </motion.div>
  </div>;
}
