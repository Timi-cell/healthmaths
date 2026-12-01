"use client";
// Removable Christmas snowfall layer.
//
// Renders a fixed, pointer-events:none decorative layer of slow snowflakes and
// sets <html data-season="christmas"> so the seasonal styles (hat, accents)
// activate. It never intercepts input and performs no per-frame React state
// updates: the flakes are generated once and animated with CSS transforms.
// Delete this file and its usage in app/layout.tsx to remove the layer.

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { isChristmasActive } from "@/lib/seasonal";

type Flake = {
  id: number;
  left: number; // vw
  size: number; // px
  duration: number; // s
  delay: number; // s (negative starts mid-fall)
  opacity: number;
  drift: number; // px horizontal drift over the fall
  crystal: boolean;
};

function makeFlakes(count: number): Flake[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    size: 2 + Math.random() * 4,
    duration: 9 + Math.random() * 12,
    delay: -Math.random() * 20,
    opacity: 0.35 + Math.random() * 0.45,
    drift: (Math.random() - 0.5) * 44,
    crystal: Math.random() < 0.16,
  }));
}

export default function ChristmasLayer() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const update = () => {
      const on = isChristmasActive();
      setActive(on);
      if (on) document.documentElement.dataset.season = "christmas";
      else delete document.documentElement.dataset.season;
    };
    update();
    // Re-check periodically so the layer switches off at the season boundary
    // even if the app stays open across midnight.
    const id = window.setInterval(update, 60_000);
    return () => {
      window.clearInterval(id);
      delete document.documentElement.dataset.season;
    };
  }, []);

  const flakes = useMemo(() => makeFlakes(16), []);
  if (!active) return null;

  return (
    <div className="xmas-layer" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className={`xmas-flake${f.crystal ? " xmas-flake--crystal" : ""}`}
          style={
            {
              left: `${f.left}vw`,
              width: `${f.size}px`,
              height: `${f.size}px`,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--xmas-drift": `${f.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}