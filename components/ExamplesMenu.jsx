"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Desktop "Examples" dropdown in the top nav: opens on click or hover, closes on
// outside click, Escape, or picking a link.
export default function ExamplesMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const pointer = useRef(null); // a mouse already opened it on hover, so its click shouldn't close it

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onPointerDown={(e) => { pointer.current = e.pointerType; }}
        onClick={() => { const mouse = pointer.current === "mouse"; pointer.current = null; setOpen((v) => (mouse ? true : !v)); }}
        className={`flex items-center gap-1 hover:text-white ${open ? "text-white" : ""}`}
      >
        Examples
        <svg viewBox="0 0 12 12" className={`h-3 w-3 transition ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 pt-3">
          <div role="menu" className="w-80 border-t-2 border-signal bg-white p-2 text-left normal-case tracking-normal shadow-2xl">
            {items.map((e) => (
              <Link key={e.href} href={e.href} role="menuitem" onClick={() => setOpen(false)} className="block px-3 py-2.5 hover:bg-fog">
                <span className="flex items-center gap-2 text-sm font-bold text-coal">{e.label}{e.isNew && <span className="bg-signal px-1.5 py-0.5 text-[0.6rem] tracking-wider text-white">NEW</span>}</span>
                <span className="block text-xs text-ash">{e.blurb}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
