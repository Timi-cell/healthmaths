"use client";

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
  return (
    <img
      src="/icon.png"
      width={width}
      height={height}
      alt={alt}
      className={["christmas-logo", className].filter(Boolean).join(" ")}
      style={{ objectFit: "contain" }}
    />
  );
}
