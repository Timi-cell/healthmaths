"use client";
import {
  memo,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";

type FlakeKind = "dot" | "crystal" | "mote";

type Flake = {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  drift: number;
  kind: FlakeKind;
};

// Deterministic pseudo-random generator so hydration and re-mounts are stable.
function seededRandom(seed: number) {
  let value = seed;
  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeFlakes(count: number, compact: boolean): Flake[] {
  const random = seededRandom(0x5eed);
  return Array.from({ length: count }, (_, id) => {
    const roll = random();
    const baseSize = compact ? 1.5 + random() * 2 : 2 + random() * 2.5;
    const duration = compact ? 13 + random() * 11 : 11 + random() * 12;
    return {
      id,
      left: 1 + random() * 98,
      size: !compact && roll < 0.12 ? baseSize + 2 : baseSize,
      duration,
      delay: -random() * duration,
      opacity: 0.35 + random() * 0.5,
      drift: (random() - 0.5) * (compact ? 30 : 46),
      kind: roll < 0.14 ? "crystal" : roll > 0.94 ? "mote" : "dot",
    };
  });
}

function ChristmasLayer({ active }: { active: boolean }) {
  const [ready, setReady] = useState(false);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    if (!active) return;

    const media = window.matchMedia("(max-width: 860px)");
    const update = () => setCompact(media.matches);

    update();
    media.addEventListener("change", update);
    setReady(true);

    return () => media.removeEventListener("change", update);
  }, [active]);

  const flakes = useMemo(
    () => (ready && active ? makeFlakes(compact ? 10 : 18, compact) : []),
    [active, compact, ready],
  );

  if (!ready || !active) return null;

  return createPortal(
    <div className="xmas-layer" aria-hidden="true">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className={`xmas-flake xmas-flake--${flake.kind}`}
          style={
            {
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              "--xmas-drift": `${flake.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>,
    document.body,
  );
}

export default memo(ChristmasLayer);
