"use client";
import { useEffect, useRef, useState, type RefObject } from "react";

interface UseScrollAnimationOptions {
  threshold?: number;
  rootMargin?: string;
  staggerDelay?: number;
  index?: number;
  enabled?: boolean;
}

export function useScrollAnimation<
  T extends HTMLElement = HTMLElement,
>({
  threshold = 0.1,
  rootMargin = "0px 0px -10% 0px",
  staggerDelay = 40,
  index = 0,
  enabled = true,
}: UseScrollAnimationOptions = {}): [
  RefObject<T | null>,
  boolean,
] {
  const ref = useRef<T>(null);
  const [isVisible, setIsVisible] = useState(false);
  const hasAnimatedRef = useRef(false);
  const animationTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }

    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || hasAnimatedRef.current) return;
          hasAnimatedRef.current = true;
          observer.unobserve(entry.target);
          const delay = Math.min(index * 4, 24);
          animationTimeoutRef.current = window.setTimeout(() => {
            setIsVisible(true);
          }, delay);
        });
      },
      {
        threshold,
        rootMargin,
      },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
      if (animationTimeoutRef.current !== null) {
        window.clearTimeout(animationTimeoutRef.current);
      }
    };
  }, [enabled, threshold, rootMargin, staggerDelay, index]);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const handler = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsVisible(true);
        hasAnimatedRef.current = true;
      }
    };
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  return [ref, isVisible];
}

interface PooledObserverEntry<T extends HTMLElement> {
  ref: RefObject<T | null>;
  setIsVisible: (visible: boolean) => void;
  hasAnimatedRef: { current: boolean };
  index: number;
  enabled: boolean;
}

const pooledObserverRef = {
  current: null as IntersectionObserver | null,
  entries: new Map<HTMLElement, PooledObserverEntry<any>>(),
  threshold: 0.1,
  rootMargin: "0px 0px -10% 0px",
};

function getPooledObserver(): IntersectionObserver {
  if (pooledObserverRef.current) return pooledObserverRef.current;

  pooledObserverRef.current = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const entryData = pooledObserverRef.entries.get(entry.target as HTMLElement);
        if (!entryData) return;
        if (!entry.isIntersecting || entryData.hasAnimatedRef.current || !entryData.enabled) return;
        entryData.hasAnimatedRef.current = true;
        pooledObserverRef.current?.unobserve(entry.target);
        const delay = Math.min(entryData.index * 4, 24);
        window.setTimeout(() => {
          entryData.setIsVisible(true);
        }, delay);
      });
    },
    {
      threshold: pooledObserverRef.threshold,
      rootMargin: pooledObserverRef.rootMargin,
    },
  );

  return pooledObserverRef.current;
}

export function usePooledScrollAnimation<
  T extends HTMLElement = HTMLElement,
>({
  threshold = 0.1,
  rootMargin = "0px 0px -10% 0px",
  index = 0,
  enabled = true,
}: UseScrollAnimationOptions = {}): [
  RefObject<T | null>,
  boolean,
] {
  const ref = useRef<T>(null);
  const [isVisible, setIsVisible] = useState(false);
  const hasAnimatedRef = useRef(false);
  const isRegisteredRef = useRef(false);

  useEffect(() => {
    pooledObserverRef.threshold = threshold;
    pooledObserverRef.rootMargin = rootMargin;
  }, [threshold, rootMargin]);

  useEffect(() => {
    if (!enabled) {
      if (isRegisteredRef.current && ref.current) {
        const observer = getPooledObserver();
        observer.unobserve(ref.current);
        pooledObserverRef.entries.delete(ref.current);
        isRegisteredRef.current = false;
      }
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) {
      setIsVisible(true);
      return;
    }

    const element = ref.current;
    if (!element) return;

    const entryData: PooledObserverEntry<T> = {
      ref,
      setIsVisible,
      hasAnimatedRef,
      index,
      enabled,
    };

    pooledObserverRef.entries.set(element, entryData);
    const observer = getPooledObserver();
    observer.observe(element);
    isRegisteredRef.current = true;

    return () => {
      if (isRegisteredRef.current && ref.current) {
        const observer = getPooledObserver();
        observer.unobserve(ref.current);
        pooledObserverRef.entries.delete(ref.current);
        isRegisteredRef.current = false;
      }
    };
  }, [enabled, index]);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const handler = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsVisible(true);
        hasAnimatedRef.current = true;
      }
    };
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  return [ref, isVisible];
}