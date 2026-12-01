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