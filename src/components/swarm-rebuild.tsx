import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { createSwarm, isSwarmLanding, swarmDefaults, type SwarmConfig } from "@/lib/swarm-rebuild";

declare global {
  interface Window { SwarmRebuild?: { start: (config?: Partial<SwarmConfig>) => void; stop: () => void; config: SwarmConfig } }
}
export function SwarmRebuild() {
  const layer = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ done: 0, total: 0, active: false, operators: 7 });
  useEffect(() => {
    if (!isSwarmLanding(window.location.pathname)) return;
    const overlay = layer.current, root = document.querySelector<HTMLElement>(".journey-site");
    if (!overlay || !root) return;
    const engine = createSwarm(root, overlay, (done, total, active) => setState({ done, total, active, operators: Number(overlay.dataset["operators"] || 7) }));
    const api = { config: { ...swarmDefaults, cursorCount: innerWidth < 700 ? 5 : 7 }, start: (options?: Partial<SwarmConfig>) => engine.start({ ...api.config, ...options }), stop: engine.stop };
    window.SwarmRebuild = api;
    const timer = window.setTimeout(() => { if (api.config.auto) api.start(); }, 1000);
    return () => { clearTimeout(timer); engine.stop(); if (window.SwarmRebuild === api) delete window.SwarmRebuild; };
  }, []);
  return <>
    <div ref={layer} className="swarm-layer" aria-hidden="true" />
    {state.active && <><div className="swarm-hud" role="status">
      <span>SWARM REBUILD</span>
      <span>{state.operators} OPERATORS</span>
      <span>{state.done}/{state.total} ELEMENTS</span>
      <progress max={state.total || 1} value={state.done} aria-label="Progres rebuild" />
    </div><Button className="swarm-skip" variant="outline" size="sm" onClick={() => window.SwarmRebuild?.stop()}>LEWATI ANIMASI</Button></>}
  </>;
}
