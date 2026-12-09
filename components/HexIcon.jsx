// Line icons that sit inside the glowing hexagon badges.
const paths = {
  "01": ( // ERP: ledger / stacked database
    <>
      <ellipse cx="12" cy="6" rx="7" ry="2.6" />
      <path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" />
      <path d="M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6" />
    </>
  ),
  "02": ( // MES: factory
    <>
      <path d="M3 20V10l5 3V10l5 3V10l5 3V4h3v16z" />
      <path d="M7 17h2M12 17h2M17 17h1" />
    </>
  ),
  "03": ( // UNS: hub and spokes
    <>
      <circle cx="12" cy="12" r="3" />
      <circle cx="4.5" cy="5" r="1.8" />
      <circle cx="19.5" cy="5" r="1.8" />
      <circle cx="4.5" cy="19" r="1.8" />
      <circle cx="19.5" cy="19" r="1.8" />
      <path d="M6 6.4 9.8 10M18 6.4 14.2 10M6 17.6l3.8-3.6M18 17.6l-3.8-3.6" />
    </>
  ),
  "04": ( // Delivery: pipeline / rocket arrow
    <>
      <path d="M4 12h11" />
      <path d="m11 7 5 5-5 5" />
      <path d="M19 5v14" />
    </>
  ),
};

export default function HexIcon({ code }) {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths[code]}
    </svg>
  );
}
