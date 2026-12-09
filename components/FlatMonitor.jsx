// Hero art for the flat theme: a desktop monitor whose four screen tiles are the
// ISA-95 layers, all wired to one Unified Namespace hub in the middle, with flat
// badges floating around it like the Midjourney mockup.

const tiles = [
  { x: 0, y: 0, fill: "#f6c453", ink: "#0f2a36", bar: "#fdf3dc", name: "ERP", sub: "L4 · orders, cost" },
  { x: 1, y: 0, fill: "#f2603f", ink: "#fdf3dc", bar: "#fbe3a1", name: "MES", sub: "L3 · work orders" },
  { x: 0, y: 1, fill: "#fbe3a1", ink: "#0f2a36", bar: "#38e1d8", name: "SCADA", sub: "L2 · lines, alarms" },
  { x: 1, y: 1, fill: "#0f2a36", ink: "#fdf3dc", bar: "#38e1d8", name: "PLC", sub: "L1 · machines" },
];

const SX = 178, SY = 148, TW = 172, TH = 118;

export default function FlatMonitor() {
  return (
    <svg
      viewBox="0 0 560 500"
      className="h-auto w-full"
      role="img"
      aria-label="A monitor showing ERP, MES, SCADA and PLC tiles, all connected to one Unified Namespace hub in the middle, with dashboards, AI and apps reading from it."
    >
      {/* navy app bar behind the monitor, with its badges */}
      <rect x="220" y="40" width="300" height="118" rx="14" fill="#0f2a36" />
      <g className="float" style={{ animationDelay: "-1s" }}>
        <circle cx="282" cy="98" r="30" fill="#f6c453" />
        <rect x="268" y="88" width="28" height="20" rx="3" fill="none" stroke="#0f2a36" strokeWidth="3" />
        <path d="M268 94h28" stroke="#0f2a36" strokeWidth="3" />
      </g>
      <g className="float" style={{ animationDelay: "-2.5s" }}>
        <circle cx="364" cy="98" r="24" fill="#38e1d8" />
        <path d="M358 88v20l16-10z" fill="#0f2a36" />
      </g>
      <g className="float">
        <circle cx="464" cy="84" r="42" fill="#38e1d8" />
        <circle cx="464" cy="84" r="42" fill="none" stroke="#0f2a36" strokeWidth="5" />
        <rect x="446" y="66" width="36" height="36" rx="5" fill="none" stroke="#0f2a36" strokeWidth="3.5" />
        <path d="M453 77h22M453 84h22M453 91h14" stroke="#0f2a36" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="190" cy="56" r="9" fill="none" stroke="#38e1d8" strokeWidth="3" />
      <path d="M199 56h21" stroke="#38e1d8" strokeWidth="2" />

      {/* monitor */}
      <rect x="156" y="126" width="388" height="296" rx="26" fill="#fdf3dc" />
      <circle cx="522" cy="146" r="7" fill="#0f2a36" />
      {tiles.map((t) => {
        const x = SX + t.x * TW, y = SY + t.y * TH;
        const dy = t.y ? 18 : 0; // bottom tiles sit their text below the hub
        return (
          <g key={t.name}>
            <rect x={x} y={y} width={TW} height={TH} fill={t.fill} />
            <text x={x + 20} y={y + 36 + dy} fill={t.ink} fontSize="22" fontWeight="700" fontFamily="var(--font-barlow)" letterSpacing="1.5">{t.name}</text>
            <text x={x + 20} y={y + 54 + dy} fill={t.ink} opacity="0.75" fontSize="10.5" fontFamily="var(--font-inter)">{t.sub}</text>
            {[0, 1, 2].map((r) => (
              <rect key={r} className="typebar" style={{ animationDelay: `${-(r + t.x + t.y * 2) * 0.7}s` }} x={x + 20} y={y + 68 + dy + r * 9} width={[118, 96, 108][r]} height="4" rx="2" fill={t.bar} />
            ))}
          </g>
        );
      })}

      {/* the UNS hub, wired to every tile */}
      <g stroke="#0f2a36" strokeWidth="3" strokeLinecap="round">
        <path d={`M${SX + TW - 36} ${SY + TH - 30}L${SX + TW - 14} ${SY + TH - 14}`} />
        <path d={`M${SX + TW + 36} ${SY + TH - 30}L${SX + TW + 14} ${SY + TH - 14}`} />
        <path d={`M${SX + TW - 36} ${SY + TH + 30}L${SX + TW - 14} ${SY + TH + 14}`} />
        <path d={`M${SX + TW + 36} ${SY + TH + 30}L${SX + TW + 14} ${SY + TH + 14}`} />
      </g>
      <circle cx={SX + TW} cy={SY + TH} r="40" fill="#38e1d8" stroke="#0f2a36" strokeWidth="5" />
      <text x={SX + TW} y={SY + TH + 4} textAnchor="middle" fill="#0f2a36" fontSize="22" fontWeight="700" fontFamily="var(--font-barlow)" letterSpacing="2">UNS</text>
      <text x={SX + TW} y={SY + TH + 18} textAnchor="middle" fill="#0f2a36" fontSize="8.5" fontWeight="700" fontFamily="var(--font-inter)" letterSpacing="1.5">MQTT</text>

      {/* stand */}
      <path d="M318 422h64l10 40h-84z" fill="#fdf3dc" />
      <rect x="282" y="458" width="136" height="9" rx="4.5" fill="#e8dcc0" />

      {/* floating badges on the left, with their wires: the consumers */}
      <g stroke="#0f2a36" strokeWidth="1.5" opacity="0.5">
        <path d="M118 182 L178 206" />
        <path d="M100 270 L178 286" />
        <path d="M110 372 L178 360" />
      </g>
      <g className="float" style={{ animationDelay: "-0.6s" }}>
        <circle cx="110" cy="178" r="26" fill="#f6c453" />
        <path d="M98 188v-8M106 188v-14M114 188v-10M122 188v-18" stroke="#0f2a36" strokeWidth="3.5" strokeLinecap="round" />
        <text x="110" y="222" textAnchor="middle" fill="#fdf3dc" fontSize="11" fontWeight="700" fontFamily="var(--font-inter)">Dashboards</text>
      </g>
      <g className="float" style={{ animationDelay: "-1.8s" }}>
        <circle cx="86" cy="268" r="30" fill="#f2603f" />
        <circle cx="86" cy="268" r="11" fill="none" stroke="#fdf3dc" strokeWidth="3.5" />
        <path d="M86 248v9M86 279v9M66 268h9M97 268h9" stroke="#fdf3dc" strokeWidth="3.5" strokeLinecap="round" />
        <text x="86" y="316" textAnchor="middle" fill="#0f2a36" fontSize="11" fontWeight="700" fontFamily="var(--font-inter)">AI agents</text>
      </g>
      <g className="float" style={{ animationDelay: "-3s" }}>
        <circle cx="100" cy="378" r="38" fill="#38e1d8" />
        <circle cx="100" cy="378" r="24" fill="#0f2a36" />
        <rect x="88" y="374" width="24" height="8" rx="4" fill="#fdf3dc" />
        <text x="100" y="434" textAnchor="middle" fill="#0f2a36" fontSize="11" fontWeight="700" fontFamily="var(--font-inter)">Apps</text>
      </g>
      <circle cx="152" cy="470" r="12" fill="#f6c453" />
      <circle cx="178" cy="484" r="7" fill="none" stroke="#f2603f" strokeWidth="3" />
    </svg>
  );
}
