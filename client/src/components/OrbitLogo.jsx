// The Orbit mark: a planet with a tilted orbit ring and a small signal moon.
// It is an inline SVG, so no image file is needed. To use your own logo,
// replace the contents of this file with an <img src="/your-logo.png" /> tag.
export default function OrbitLogo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#3d5afe" />
      <ellipse cx="32" cy="32" rx="22" ry="9" fill="none" stroke="#c7d0ff" strokeWidth="3" transform="rotate(-28 32 32)" />
      <circle cx="32" cy="32" r="9" fill="#fff" />
      <circle cx="50" cy="22" r="4.5" fill="#ffb020" />
    </svg>
  );
}
