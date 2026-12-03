/** Public promotion pages only; any unknown or internal path stays animation-free. */
export const swarmPages = ["/", "/layanan", "/tentang-kami", "/rute-pengiriman", "/kontak"] as const;
export const isSwarmLanding = (pathname: string) => (swarmPages as readonly string[]).includes(pathname);

export type SwarmConfig = {
  cursorCount: number; colors: string[]; speed: number; duration: number;
  order: string[]; auto: boolean;
};
export const swarmDefaults: SwarmConfig = {
  cursorCount: 7,
  colors: ["var(--swarm-red)", "var(--swarm-blue)", "var(--swarm-cyan)", "var(--swarm-green)", "var(--swarm-yellow)", "var(--swarm-purple)", "var(--swarm-orange)"],
  speed: 1, duration: 180000, auto: true,
  order: [".j-backdrop", ".j-nav .j-logo", ".j-links a", ".j-btn-sm", ".j-burger", ".s-hero > img", ".s-hero-in > *", ".j-hero > *", ".j-cue", ".j-blk:not(.j-hero):not(.j-cue) > *", ".site-page main .j-wrap > *", ".j-sec .j-eyebrow", ".j-sec h2", ".j-sec .j-lead", ".j-adv-card", ".j-map", ".j-note", ".j-collage", ".j-more", ".j-cta-sec .j-btn", ".j-phone", ".s-foot-grid > *", ".s-foot-base"],
};
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2;
const names = ["Ayu", "Bima", "Citra", "Dani", "Eka", "Fajar", "Gita"];
type Item = { el: HTMLElement; state: "waiting" | "working" | "done" };
type Operator = {
  cursor: HTMLElement; outline: HTMLElement; scan: HTMLElement;
  item?: Item | undefined; phase: "idle" | "move" | "dwell" | "build";
  x: number; y: number; fx: number; fy: number; tx: number; ty: number;
  start: number; duration: number; bend: number; pace: number;
  seed: number; jobs: number; ready: number; idleUntil: number;
};

/** Independent visual jobs; simulated clicks never dispatch native events. */
export function createSwarm(root: HTMLElement, layer: HTMLElement, update: (done: number, total: number, active: boolean) => void) {
  let raf = 0, running = false;
  let restore: (() => void)[] = [];
  const stop = () => {
    running = false; cancelAnimationFrame(raf);
    restore.reverse().forEach(fn => fn()); restore = [];
    layer.replaceChildren(); update(0, 0, false);
  };
  const start = (options: Partial<SwarmConfig> = {}) => {
    stop();
    if (!isSwarmLanding(location.pathname) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const path = location.pathname;
    const config = { ...swarmDefaults, ...options };
    const speed = clamp(config.speed || 1, .1, 10);
    const elements = [...new Set(config.order.flatMap(selector => [...root.querySelectorAll<HTMLElement>(selector)]))];
    const targets = elements.filter(el => !elements.some(parent => parent !== el && parent.contains(el)))
      .filter(el => getComputedStyle(el).display !== "none");
    if (!targets.length) return;
    const items: Item[] = targets.map(el => ({ el, state: "waiting" }));
    running = true;
    const saveStyle = (el: HTMLElement, key: string, value?: string) => {
      const old = el.style.getPropertyValue(key), priority = el.style.getPropertyPriority(key);
      restore.push(() => { if (old) el.style.setProperty(key, old, priority); else el.style.removeProperty(key); });
      if (value !== undefined) el.style.setProperty(key, value, "important");
    };
    const scroll = { x: scrollX, y: scrollY };
    saveStyle(document.documentElement, "scroll-behavior", "auto");
    saveStyle(document.documentElement, "overflow", "hidden");
    const onResize = () => stop();
    addEventListener("resize", onResize);
    restore.push(() => {
      removeEventListener("resize", onResize);
      if (location.pathname === path) window.scrollTo(scroll.x, scroll.y);
    });
    // A single scoped flag makes hidden scroll-story captions measurable without changing their final styles.
    const previousFlag = root.hasAttribute("data-swarm-running");
    root.setAttribute("data-swarm-running", "");
    restore.push(() => { if (!previousFlag) root.removeAttribute("data-swarm-running"); });
    targets.forEach(el => saveStyle(el, "clip-path"));
    window.scrollTo(0, 0);
    // Write styles only when the rounded value changes, avoiding needless style recalculation per frame.
    const written = new WeakMap<HTMLElement, Record<string, string>>();
    const put = (el: HTMLElement, key: string, value: string, important = false) => {
      const cache = written.get(el) ?? {}; if (cache[key] === value) return;
      cache[key] = value; written.set(el, cache); el.style.setProperty(key, value, important ? "important" : "");
    };
    const make = (cls: string, parent = layer) => {
      const el = document.createElement("div"); el.className = cls; parent.append(el); return el;
    };
    const sweep = make("swarm-sweep");
    const count = clamp(Math.floor(config.cursorCount) || 7, 1, 14);
    layer.dataset["operators"] = String(count);
    const operators: Operator[] = Array.from({ length: count }, (_, i) => {
      const cursor = make("swarm-cursor");
      const color = config.colors[i % config.colors.length] ?? swarmDefaults.colors[0] ?? "var(--primary)";
      cursor.style.setProperty("--operator-color", color);
      const arrow = document.createElement("span"); arrow.className = "swarm-arrow";
      const label = document.createElement("span"); label.className = "swarm-name"; label.textContent = names[i % names.length] ?? "Operator";
      cursor.append(arrow, label);
      const outline = make("swarm-outline"); outline.style.setProperty("--operator-color", color); outline.hidden = true;
      const scan = make("swarm-scan", outline);
      const x = i % 2 ? innerWidth + 60 : -80, y = 80 + Math.random() * Math.max(1, innerHeight - 200);
      cursor.dataset["jobs"] = "0";
      return { cursor, outline, scan, phase: "idle", x, y, fx: x, fy: y, tx: x, ty: y, start: 0, duration: 0, bend: 0, pace: .65 + Math.random() * .85,
        seed: i * 2.4 + Math.random(), jobs: 0, ready: Math.random() * 200 / speed, idleUntil: 0 };
    });
    let done = 0, lastDone = -1, finish = 0, lastTime = performance.now();
    const begin = lastTime;
    const sceneScroll = (item: Item) => {
      if (item.el.closest(".j-hero, .j-cue")) return 0;
      const scene = item.el.closest<HTMLElement>("[data-scene]");
      if (scene) {
        const box = scene.getBoundingClientRect();
        const offset = item.el.closest(".pos-top") ? .05 : .35;
        return clamp(box.top + scrollY + box.height * offset, 0, document.documentElement.scrollHeight - innerHeight);
      }
      const box = item.el.getBoundingClientRect();
      if (box.top >= 68 && box.bottom < innerHeight - 120) return scrollY;
      if (item.el.closest(".j-nav") || item.el.matches(".j-backdrop")) return 0;
      return clamp(box.top + scrollY - innerHeight * .28, 0, document.documentElement.scrollHeight - innerHeight);
    };
    const positionOutline = (op: Operator, box: DOMRect) => {
      put(op.outline, "transform", `translate3d(${box.left.toFixed(1)}px,${box.top.toFixed(1)}px,0)`);
      put(op.outline, "width", `${box.width.toFixed(1)}px`); put(op.outline, "height", `${box.height.toFixed(1)}px`);
    };
    // Read layout once per target per frame; an offscreen queue head must not block visible jobs.
    const boxes = new Map<HTMLElement, DOMRect>();
    const rect = (el: HTMLElement) => {
      const cached = boxes.get(el);
      if (cached) return cached;
      const box = el.getBoundingClientRect(); boxes.set(el, box); return box;
    };
    const claim = (op: Operator, now: number) => {
      const item = items.find(it => {
        if (it.state !== "waiting") return false;
        const box = rect(it.el);
        if (box.width < 2 || box.height < 2 || (it.el.closest(".j-nav") && (box.bottom < 0 || box.left > innerWidth || box.right < 0))) {
          it.state = "done"; done++; return false;
        }
        return box.bottom > 0 && box.top < innerHeight - 8 && box.right > 0 && box.left < innerWidth
          && Math.abs(sceneScroll(it) - scrollY) <= 50;
      });
      if (!item) return;
      const box = rect(item.el);
      item.state = "working"; op.item = item; op.phase = "move";
      op.fx = op.x; op.fy = op.y;
      op.tx = clamp(box.left + box.width * (.1 + Math.random() * .25), 16, innerWidth - 90);
      op.ty = clamp(box.top + box.height * (.3 + Math.random() * .4), 72, innerHeight - 120);
      const distance = Math.hypot(op.tx - op.x, op.ty - op.y);
      op.duration = clamp((400 + distance * .8) * op.pace / speed, 180, 2200);
      op.bend = (Math.random() < .5 ? -1 : 1) * (35 + Math.random() * 80 + Math.min(distance, 400) * .18); op.start = now;
      op.cursor.dataset["target"] = String(items.indexOf(item));
    };
    update(0, targets.length, true);
    const tick = (now: number) => {
      if (!running || location.pathname !== path) { stop(); return; }
      const elapsed = now - begin, dt = Math.min(64, now - lastTime); lastTime = now;
      boxes.clear();
      // Preserve the normal first view, sweep it away completely, then start actual cursor jobs.
      if (elapsed < 2400 / speed) {
        const conceal = clamp((elapsed - 700 / speed) / (1400 / speed));
        put(sweep, "transform", `translate3d(0,${(conceal * innerHeight).toFixed(1)}px,0)`);
        put(sweep, "opacity", elapsed > 700 / speed && conceal < 1 ? "1" : "0");
        targets.forEach((el, i) => {
          const p = clamp((conceal - i / targets.length * .45) / .55);
          if (conceal > 0) put(el, "clip-path", `inset(0 0 0 ${+(p * 100).toFixed(1)}%)`, true);
        });
      } else {
        sweep.hidden = true;
        const busy = operators.some(op => op.item);
        if (!busy) {
          const next = items.find(item => item.state === "waiting");
          if (next) {
            const goal = sceneScroll(next), delta = goal - scrollY;
            window.scrollTo(0, Math.abs(delta) < 3 ? goal : scrollY + delta * (1 - Math.exp(-dt / 90)));
          }
        }
        // Operators with fewer completed jobs get first choice; each target has exactly one owner.
        [...operators].sort((a, b) => a.jobs - b.jobs).forEach(op => {
          put(op.cursor, "opacity", "1");
          if (op.phase === "idle" && elapsed > 2400 / speed + op.ready) claim(op, now);
          const item = op.item;
          if (!item) {
            // Stay visibly active while another scene is being revealed; never park offscreen.
            if (now > op.idleUntil) {
              op.tx = 24 + Math.random() * Math.max(1, innerWidth - 115);
              op.ty = 85 + Math.random() * Math.max(1, innerHeight - 230);
              op.idleUntil = now + (450 + Math.random() * 800) / speed;
            }
            const follow = 1 - Math.exp(-dt / (220 * op.pace / speed));
            op.x += (op.tx - op.x) * follow + Math.sin(now / 230 + op.seed) * .35;
            op.y += (op.ty - op.y) * follow + Math.cos(now / 280 + op.seed) * .35;
            op.cursor.dataset["phase"] = "idle";
            put(op.cursor, "transform", `translate3d(${op.x.toFixed(1)}px,${op.y.toFixed(1)}px,0)`);
            return;
          }
          const box = rect(item.el);
          positionOutline(op, box);
          const p = clamp((now - op.start) / op.duration);
          if (op.phase === "move") {
            const travel = clamp(p / .8);
            const u = p < .8 ? ease(travel) * 1.025 : 1.025 - .025 * ease((p - .8) / .2);
            const dx = op.tx - op.fx, dy = op.ty - op.fy, distance = Math.hypot(dx, dy) || 1;
            const curve = Math.sin(Math.PI * travel) * op.bend + Math.sin(2 * Math.PI * travel) * op.bend * .2;
            op.x = op.fx + dx * u - dy / distance * curve;
            op.y = op.fy + dy * u + dx / distance * curve;
            if (p === 1) { op.phase = "dwell"; op.start = now; op.duration = (150 + Math.random() * 250) / speed; op.outline.hidden = false; }
          } else if (op.phase === "dwell") {
            op.x = op.tx + Math.sin(now / 90 + op.seed) * .7;
            op.y = op.ty + Math.cos(now / 110 + op.seed) * .5;
            if (p === 1) {
            op.cursor.classList.add("swarm-click");
            const ripple = make("swarm-ripple", op.cursor);
            ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
            op.phase = "build"; op.start = now; op.duration = (500 + Math.min(box.width, 900) * .7) * op.pace / speed;
            }
          } else if (op.phase === "build") {
            const reveal = ease(p);
            put(item.el, "clip-path", `inset(0 ${+((1 - reveal) * 100).toFixed(1)}% 0 0)`, true);
            put(op.scan, "left", `${+(reveal * 100).toFixed(1)}%`);
            const follow = 1 - Math.exp(-dt / 70);
            op.x += (clamp(box.left + box.width * reveal, 16, innerWidth - 90) - op.x) * follow;
            op.y += (clamp(box.top + box.height * (.5 + .18 * Math.sin(p * 8 + op.seed)), 72, innerHeight - 120) - op.y) * follow;
            if (now - op.start > 140) op.cursor.classList.remove("swarm-click");
            if (p === 1) {
              item.state = "done"; done++; op.jobs++; op.cursor.dataset["jobs"] = String(op.jobs);
              op.item = undefined; op.phase = "idle"; op.outline.hidden = true;
              delete op.cursor.dataset["target"];
            }
          }
          op.cursor.dataset["phase"] = op.phase;
          op.x = clamp(op.x, 8, innerWidth - 82); op.y = clamp(op.y, 60, innerHeight - 105);
          put(op.cursor, "transform", `translate3d(${op.x.toFixed(1)}px,${op.y.toFixed(1)}px,0)`);
        });
      }
      if (done !== lastDone) { update(done, targets.length, true); lastDone = done; }
      if (done === items.length) {
        if (!finish) finish = now;
        operators.forEach(op => put(op.cursor, "opacity", "0"));
        window.scrollTo(0, scrollY * (1 - Math.min(1, dt / 100)));
        if (now - finish > 1600 / speed) { stop(); return; }
      }
      // Safety deadline always restores every native element, even if layout changes mid-run.
      if (elapsed > Math.max(4000, config.duration / speed)) { stop(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  return { start, stop };
}
