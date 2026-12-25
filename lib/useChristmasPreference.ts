"use client";
import { useCallback, useEffect, useState } from "react";
import { KEYS, load, save } from "./store";
import { isChristmasActive } from "./seasonal";

export function resolveChristmasPreference(
  stored: boolean | null,
  seasonActive: boolean,
): boolean {
  return stored ?? seasonActive;
}

export function useChristmasPreference() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const stored = load<boolean | null>(KEYS.christmas, null);
    setEnabled(resolveChristmasPreference(stored, isChristmasActive()));

    const onStorage = (event: StorageEvent) => {
      if (event.key !== KEYS.christmas) return;
      const next =
        event.newValue === "true"
          ? true
          : event.newValue === "false"
            ? false
            : null;
      setEnabled(resolveChristmasPreference(next, isChristmasActive()));
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback(() => {
    setEnabled((current) => {
      const next = !current;
      save(KEYS.christmas, next);
      return next;
    });
  }, []);

  return { enabled, toggle };
}