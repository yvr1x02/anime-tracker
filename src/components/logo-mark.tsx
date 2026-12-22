// ユ, the katakana for "yu", with a play sign in its open side. The same drawing is in src/app/icon.svg.
export function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="site-logo-mark">
      <path d="M5 6h18v16h5v4H4v-4h15V10H5z" fill="var(--color-on-accent)" />
      <path d="M7 11.5l8.5 4.5L7 20.5z" fill="var(--color-ink)" />
    </svg>
  );
}
