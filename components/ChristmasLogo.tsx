"use client";
import { useChristmas } from "./useChristmas";

interface ChristmasLogoProps {
  width: number;
  height: number;
  alt?: string;
  className?: string;
}

export default function ChristmasLogo({
  width,
  height,
  alt = "HealthMaths",
  className,
}: ChristmasLogoProps) {
  const isChristmas = useChristmas();

  if (!isChristmas) {
    return null;
  }

  return (
    <img
      src="/icon.jpg"
      width={width}
      height={height}
      alt={alt}
      className={["christmas-logo", className].filter(Boolean).join(" ")}
      style={{ objectFit: "contain" }}
    />
  );
}
