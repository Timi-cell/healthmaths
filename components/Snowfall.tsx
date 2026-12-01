"use client";
import { useEffect, useRef, useState } from "react";
import { useChristmas } from "./useChristmas";

export default function Snowfall() {
  const isChristmas = useChristmas();
  const flakesRef = useRef<HTMLDivElement[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const [flakes, setFlakes] = useState<number[]>([]);

  useEffect(() => {
    if (!isChristmas) return;

    const count = 50;
    const newFlakes = Array.from({ length: count }, (_, i) => i);
    setFlakes(newFlakes);

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isChristmas]);

  useEffect(() => {
    if (!isChristmas || flakes.length === 0) return;

    const flakeElements = flakesRef.current;
    const startTimes = flakes.map(() => Math.random() * 10000);
    const durations = flakes.map(() => 8000 + Math.random() * 8000);
    const drifts = flakes.map(() => (Math.random() - 0.5) * 200);
    const sizes = flakes.map(() => 4 + Math.random() * 8);
    const opacities = flakes.map(() => 0.4 + Math.random() * 0.6);

    const animate = (timestamp: number) => {
      flakes.forEach((_, i) => {
        const el = flakeElements[i];
        if (!el) return;

        const elapsed = (timestamp - startTimes[i]) % durations[i];
        const progress = elapsed / durations[i];

        const y = progress * 110;
        const x = drifts[i] * Math.sin(progress * Math.PI * 2);
        const opacity = opacities[i] * (1 - progress * 0.5);

        el.style.transform = `translate3d(${x}px, ${y}vh, 0) rotate(${progress * 360}deg)`;
        el.style.opacity = String(opacity);
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isChristmas, flakes]);

  if (!isChristmas) {
    return null;
  }

  return (
    <div className="snowfall" aria-hidden="true">
      {flakes.map((_, i) => (
        <div
          key={i}
          className="snowfall-flake"
          ref={(el) => {
            if (el) flakesRef.current[i] = el;
          }}
          style={{
            left: `${Math.random() * 100}%`,
            width: `${4 + Math.random() * 8}px`,
            height: `${4 + Math.random() * 8}px`,
            animationDuration: `${8 + Math.random() * 8}s`,
            animationDelay: `${Math.random() * 10}s`,
          }}
        />
      ))}
    </div>
  );
}