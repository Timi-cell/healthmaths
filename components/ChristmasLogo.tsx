// Reusable Christmas logo treatment for the removable seasonal layer.
//
// Renders the existing HealthMaths logo asset unchanged and overlays a small
// Santa hat. The hat is hidden unless the seasonal layer is active (the
// ChristmasLayer sets <html data-season="christmas">), so this component is a
// no-op visually outside the season. Delete this file and replace usages with
// the original <img> to remove the treatment in January.
//
// The hat is an inline SVG sized relative to the logo, so it scales with every
// logo size without touching the brand asset or shifting layout.

type Props = {
  /** Logo edge length in pixels (matches the original <img> width/height). */
  size: number;
  /** Alt text for the logo image (empty for decorative repeats). */
  alt?: string;
  /** Class for the inner <img> (defaults to the standard "logo-mark"). */
  imgClassName?: string;
};

export default function ChristmasLogo({
  size,
  alt = "",
  imgClassName = "logo-mark",
}: Props) {
  return (
    <span className="xmas-logo" style={{ width: size, height: size }}>
      <img
        className={imgClassName || undefined}
        src="/icon-192.png"
        width={size}
        height={size}
        alt={alt}
      />
      <svg
        className="xmas-hat"
        viewBox="0 0 100 92"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="xmasHatRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ef4444" />
            <stop offset="1" stopColor="#b91c1c" />
          </linearGradient>
        </defs>
        {/* cone */}
        <path
          d="M22 68 C 26 34, 48 10, 72 16 C 64 24, 68 30, 78 30 C 70 38, 52 52, 22 68 Z"
          fill="url(#xmasHatRed)"
        />
        {/* soft shadow on the cone's right edge */}
        <path
          d="M72 16 C 64 24, 68 30, 78 30 C 70 38, 52 52, 22 68 C 40 52, 60 34, 72 16 Z"
          fill="#7f1d1d"
          opacity="0.18"
        />
        {/* fur brim */}
        <rect x="12" y="64" width="76" height="20" rx="10" fill="#ffffff" />
        <rect
          x="12"
          y="64"
          width="76"
          height="20"
          rx="10"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="1.5"
        />
        {/* pom-pom */}
        <circle cx="80" cy="30" r="11" fill="#ffffff" />
        <circle cx="76.5" cy="26.5" r="3.2" fill="#f1f5f9" />
      </svg>
    </span>
  );
}