/* Coins glyph in Clay's info-box manner: a small green line icon of a
   coin stack, drawn inline so it stays crisp at box size. Shared by the
   pack and plan cards' info boxes. */
export default function CoinsIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#0A7A44" strokeWidth="1.7" aria-hidden className="shrink-0">
      <ellipse cx="12" cy="5.6" rx="7" ry="2.9" />
      <path d="M5 5.6v6.2c0 1.6 3.1 2.9 7 2.9s7-1.3 7-2.9V5.6" />
      <path d="M5 11.8v6.2c0 1.6 3.1 2.9 7 2.9s7-1.3 7-2.9v-6.2" />
    </svg>
  );
}
