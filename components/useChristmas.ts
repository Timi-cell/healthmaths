"use client";
import { useEffect, useState } from "react";
import { isChristmasActive } from "@/lib/seasonal";

export function useChristmas(): boolean {
  const [isChristmas, setIsChristmas] = useState(false);

  useEffect(() => {
    setIsChristmas(isChristmasActive());
  }, []);

  return isChristmas;
}