import Image from "next/image";
import Link from "next/link";
import HexIcon from "@/components/HexIcon";
import ContactForm from "@/components/ContactForm";
import ExamplesMenu from "@/components/ExamplesMenu";
import {
  links,
  nav,
  examples,
  hero,
  stats,
  capabilities,
  projects,
  experience,
  testimonials,
} from "@/lib/content";

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-10";

// Flat palette, in the order cards cycle through it.
const swatch = [
  { bg: "bg-mustard", ink: "text-navy", chip: "bg-navy text-mustard" },
  { bg: "bg-coral", ink: "text-cream", chip: "bg-cream text-coral" },
  { bg: "bg-aqua", ink: "text-navy", chip: "bg-navy text-aqua" },
  { bg: "bg-navy", ink: "text-cream", chip: "bg-mustard text-navy" },
];

function SectionHead({ kicker, title, tone = "dark", aside }) {
  const t = tone === "dark" ? "text-navy" : "text-mustard";
  const k = tone === "dark" ? "text-teal" : "text-aqua";
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6 sm:mb-14">
      <div>
        <p className={`text-xs font-bold tracking-[0.25em] uppercase ${k}`}>{kicker}</p>
        <h2 className={`display mt-3 text-5xl sm:text-7xl ${t}`}>{title}</h2>
        <span className={`mt-4 block h-1.5 w-16 rounded-full ${tone === "dark" ? "bg-coral" : "bg-aqua"}`} />
      </div>
      {aside && <p className={`max-w-sm leading-relaxed ${tone === "dark" ? "text-navy/70" : "text-cream/75"}`}>{aside}</p>}
    </div>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-30 bg-[#07142c]/90 backdrop-blur">
      <div className={`${wrap} flex h-[4.5rem] items-center justify-between`}>
        <a href="#top" className="pill bg-cream px-4 py-2 text-teal shadow-[0_4px_0_#0f4450]">
          <Image src="/logo.svg" alt="" width={22} height={22} />
          <span className="display text-lg">
            Mike<span className="text-coral">The</span>Merchant
          </span>
        </a>
        <nav className="hidden items-center gap-7 text-xs font-bold tracking-[0.18em] text-cream/85 uppercase md:flex [&_button]:uppercase [&_button]:tracking-[0.18em]">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="hover:text-mustard">
              {n.label}
            </a>
          ))}
          <ExamplesMenu items={examples} />
          <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-mustard">
            LinkedIn
          </a>
        </nav>
        <details className="relative md:hidden">
          <summary className="pill cursor-pointer list-none bg-mustard px-4 py-2 text-sm text-navy">Menu</summary>
          <div className="absolute right-0 mt-3 flex w-64 flex-col gap-3 rounded-2xl bg-cream p-4 text-sm font-semibold text-navy shadow-[0_8px_0_#0f2a36]">
            {nav.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
            <div className="border-t-2 border-navy/10 pt-3">
              <p className="mb-2 text-xs font-bold tracking-[0.2em] text-coral uppercase">Examples</p>
              <div className="flex flex-col gap-2.5">
                {examples.map((e) => (
                  <a key={e.href} href={e.href}>
                    {e.label}
                    {e.isNew && <span className="ml-2 rounded-full bg-coral px-2 py-0.5 text-[0.65rem] text-cream">NEW</span>}
                  </a>
                ))}
              </div>
            </div>
            <div className="border-t-2 border-navy/10" />
            <a href={links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href={links.youtube} target="_blank" rel="noopener noreferrer">YouTube</a>
          </div>
        </details>
      </div>
      <div className={wrap}>
        <div className="h-px bg-cream/25" />
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-[linear-gradient(100deg,#07142c_0%,#0a2747_38%,#0c6a87_72%,#11a3bc_100%)]">
      {/* studio light behind the head */}
      <div className="pointer-events-none absolute top-[-10%] right-[8%] h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,rgb(80_210_235/0.35),transparent_62%)]" />
      <div className={`${wrap} relative grid min-h-[38rem] items-end lg:min-h-[44rem] lg:grid-cols-[1fr_1.05fr]`}>
        <div className="relative z-10 self-center pt-14 pb-4 lg:pb-24">
          <p className="text-xs font-bold tracking-[0.25em] text-aqua uppercase">{hero.kicker}</p>
          <h1 className="mt-5 text-5xl leading-[1.05] font-extrabold tracking-tight text-white sm:text-7xl">
            {hero.title[0]}
            <br />
            <span className="text-[#5fe3f0]">{hero.title[1]}</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/75">{hero.lead}</p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <a href="#projects" className="pill bg-[#1a8cff] px-8 py-3.5 text-white shadow-[0_10px_30px_-8px_#1a8cff]">
              See the work
            </a>
            <a href="#contact" className="pill border-2 border-white/25 px-7 py-3 text-white hover:border-white/60">
              Get in touch
            </a>
          </div>
          <div className="mt-10 text-sm leading-relaxed text-white/70">
            <p className="font-bold text-white">Mike Bender</p>
            <p>25 years building software for manufacturers</p>
          </div>
        </div>
        <div className="relative -mx-5 flex h-[26rem] items-end justify-center sm:h-[32rem] lg:mx-0 lg:h-full lg:min-h-[44rem]">
          <Image
            src="/people/mike-hero.webp"
            alt="Mike Bender"
            width={900}
            height={969}
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="h-full w-auto max-w-none object-contain object-bottom drop-shadow-[0_30px_60px_rgb(4_12_28/0.6)] lg:absolute lg:bottom-0 lg:left-1/2 lg:h-[96%] lg:-translate-x-1/2"
          />
        </div>
      </div>
      <HeroBand />
    </section>
  );
}

// The design's lower band: three-plus columns on blue, cut by a dark diagonal.
function HeroBand() {
  const icons = [
    <path key="a" d="M4 20h16M6 16V8M11 16V4M16 16v-6" />,
    <path key="b" d="M12 3a9 9 0 1 0 9 9M12 7v5l3 2M17 3h4v4" />,
    <path key="c" d="M4 12l5 5L20 6" />,
    <path key="d" d="M12 3v18M17 7.5C17 5.6 14.8 4.5 12 4.5S7 5.6 7 7.5s2 2.8 5 3.4 5 1.6 5 3.6-2.2 3-5 3-5-1.1-5-3" />,
  ];
  return (
    <div className="relative bg-[linear-gradient(110deg,#0e3f6e,#1572a8_55%,#1386b8)]">
      <div className="pointer-events-none absolute inset-0 hidden bg-[#0d1830] lg:block [clip-path:polygon(62%_100%,100%_18%,100%_100%)]" />
      <div className={`${wrap} relative grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4`}>
        {stats.map((s, i) => (
          <div key={s.label} className="text-center">
            <svg viewBox="0 0 24 24" className="mx-auto h-11 w-11 text-white" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {icons[i]}
            </svg>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-white">{s.value}</p>
            <p className="mx-auto mt-2 max-w-[15rem] text-sm leading-relaxed text-white/70">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Work() {
  const icon = ["bg-aqua text-navy", "bg-coral text-cream", "bg-teal text-mustard", "bg-navy text-aqua"];
  return (
    <section id="work" className="bg-mustard py-20 sm:py-28">
      <div className={wrap}>
        <SectionHead kicker="What I do" title="Four layers, one picture." aside="Every system in the plant, reading from the same live picture of the factory." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((c, i) => (
            <div key={c.title} className="flat-card bg-cream p-6 shadow-[0_8px_0_#d9a232]">
              <div className={`grid h-16 w-16 place-items-center rounded-full ${icon[i]}`}>
                <HexIcon code={c.code} />
              </div>
              <p className="mt-5 text-xs font-bold tracking-[0.2em] text-coral">{c.code}</p>
              <h3 className="display mt-1 text-3xl text-navy">{c.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-navy/70">{c.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ExampleIcon({ href }) {
  const common = { viewBox: "0 0 48 48", className: "h-12 w-12", "aria-hidden": true };
  if (href === "/bolt-rush")
    return (
      <svg {...common}>
        <rect x="6" y="6" width="36" height="36" rx="6" fill="none" stroke="currentColor" strokeWidth="3.5" />
        <path d="M6 18h14M28 18v12M20 30h16" stroke="currentColor" strokeWidth="3.5" />
        <rect x="11" y="23" width="9" height="9" rx="2.5" fill="currentColor" />
        <circle cx="34" cy="12" r="2.5" fill="currentColor" />
        <circle cx="14" cy="38" r="2.5" fill="currentColor" />
      </svg>
    );
  if (href === "/dashboard")
    return (
      <svg {...common} fill="currentColor">
        <rect x="8" y="26" width="7" height="14" rx="2" />
        <rect x="20" y="16" width="7" height="24" rx="2" />
        <rect x="32" y="8" width="7" height="32" rx="2" />
      </svg>
    );
  if (href === "/chess")
    return (
      <svg {...common} fill="currentColor">
        <circle cx="24" cy="12" r="6" />
        <path d="M17 40h14l-3-14h-8z" />
        <rect x="12" y="38" width="24" height="5" rx="2" />
      </svg>
    );
  if (href === "/rpg")
    return (
      <svg {...common} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
        <path d="M34 8 14 28M30 8h4v4M12 26l10 10M10 38l6-6" />
      </svg>
    );
  return (
    <svg {...common} fill="currentColor">
      <path d="M24 6l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" />
    </svg>
  );
}

function Examples() {
  return (
    <section id="examples" className="bg-cream py-20 sm:py-28">
      <div className={wrap}>
        <SectionHead kicker="Live on this site" title="Play the examples." aside="Built here and deployed here. Open one and try it." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {examples.map((e, i) => {
            const sw = e.isNew ? swatch[1] : swatch[[0, 2, 3, 0][i % 4]];
            return (
              <Link key={e.href} href={e.href} className={`flat-card group relative flex flex-col p-6 ${sw.bg} ${sw.ink} ${e.isNew ? "lg:col-span-1 ring-4 ring-navy" : ""}`}>
                {e.isNew && <span className="absolute -top-3 right-5 rounded-full bg-navy px-3 py-1 text-xs font-bold tracking-wider text-mustard">NEW</span>}
                <ExampleIcon href={e.href} />
                <h3 className="display mt-6 text-3xl">{e.label}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed opacity-80">{e.blurb}</p>
                <span className={`pill mt-5 w-fit px-4 py-2 text-sm ${sw.chip}`}>{e.isNew ? "Play now →" : "Open →"}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Projects() {
  return (
    <section id="projects" className="bg-sand py-20 sm:py-28">
      <div className={wrap}>
        <SectionHead kicker="Built in the open" title="Projects." aside="Labs, case studies and frameworks. Every one has the code or the story behind it." />
        <div className="grid gap-7 md:grid-cols-2">
          {projects.map((p, i) => {
            const sw = swatch[i % 4];
            return (
              <article key={p.slug} className="flat-card flex flex-col overflow-hidden bg-cream shadow-[0_8px_0_#e0c27a]">
                <div className={`${sw.bg} ${sw.ink} relative p-6 sm:p-7`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-bold tracking-wider uppercase ${sw.chip}`}>{p.thumb.kicker}</span>
                    {p.status && <span className="rounded-full border-2 border-current px-3 py-0.5 text-xs font-bold">{p.status}</span>}
                    {p.thumb.stat && <span className="display text-4xl">{p.thumb.stat}</span>}
                  </div>
                  <p className="display mt-6 text-5xl">
                    {p.thumb.lines[0]}
                    <br />
                    <span className="opacity-70">{p.thumb.lines[1]}</span>
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                    {p.thumb.chain.map((c, j) => (
                      <span key={c} className="flex items-center gap-1.5">
                        {j > 0 && <span className="h-0.5 w-3 rounded bg-current opacity-50" />}
                        <span className="rounded-full bg-cream/90 px-2.5 py-1 text-navy">{c}</span>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <h3 className="display text-3xl text-navy">{p.title}</h3>
                  <p className="mt-2 font-bold text-coral">{p.result}</p>
                  <p className="mt-3 flex-1 leading-relaxed text-navy/70">{p.body}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {p.tags.map((t) => (
                      <span key={t} className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-navy/80">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {p.video && (
                      <a href={p.video} target="_blank" rel="noopener noreferrer" className="pill bg-coral px-5 py-2.5 text-sm text-cream">
                        ▶ Watch the video
                      </a>
                    )}
                    <a href={p.repo} target="_blank" rel="noopener noreferrer" className="pill bg-navy px-5 py-2.5 text-sm text-cream">
                      {p.video ? "Case study" : "See the code"}
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience" className="bg-teal py-20 sm:py-28">
      <div className={`${wrap} grid gap-12 lg:grid-cols-[0.8fr_1.2fr]`}>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHead kicker="25 years on the floor" title="Experience." tone="light" />
          <p className="max-w-sm leading-relaxed text-cream/75">
            From AS/400 to SAP S/4 and a Unified Namespace: always on the line between the business and the machines.
          </p>
        </div>
        <ol className="relative">
          <span className="absolute top-3 bottom-3 left-[13px] w-1 rounded-full bg-cream/15" />
          {experience.map((e, i) => (
            <li key={e.role + e.when} className="relative pb-5 pl-12 last:pb-0">
              <span className={`absolute top-6 left-0 h-[30px] w-[30px] rounded-full border-[5px] border-teal ${i === 0 ? "bg-mustard" : "bg-aqua"}`} />
              <div className="rounded-3xl bg-teal-deep p-6">
                <p className="text-xs font-bold tracking-[0.2em] text-aqua uppercase">{e.when}</p>
                <h3 className="display mt-2 text-3xl text-cream">{e.role}</h3>
                <p className="font-semibold text-mustard">{e.org}</p>
                {e.note && <p className="mt-3 leading-relaxed text-cream/70">{e.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Testimonials() {
  const quote = ["bg-mustard text-navy", "bg-coral text-cream", "bg-aqua text-navy"];
  return (
    <section className="bg-cream py-20 sm:py-24">
      <div className={`${wrap} grid gap-6 md:grid-cols-3`}>
        {testimonials.map((t, i) => (
          <figure key={t.name} className="flat-card flex flex-col bg-white p-7 shadow-[0_8px_0_#ead9b4]">
            <span className={`display grid h-14 w-14 place-items-center rounded-full pt-4 text-6xl ${quote[i % 3]}`}>&ldquo;</span>
            <blockquote className="display mt-5 flex-1 text-3xl text-navy">{t.quote}</blockquote>
            <figcaption className="mt-6 flex items-center gap-3">
              <Image src={t.image} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
              <span className="text-sm">
                <span className="block font-bold text-navy">{t.name}</span>
                <span className="text-navy/60">{t.title}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="bg-navy py-20 sm:py-28">
      <div className={`${wrap} grid gap-12 lg:grid-cols-2`}>
        <div>
          <SectionHead kicker="Get in touch" title="Let's connect the floor." tone="light" />
          <p className="max-w-md leading-relaxed text-cream/75">
            ERP, MES or a Unified Namespace that needs to talk to all of it. Send a note, or find me where I post the work.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {[
              ["LinkedIn", links.linkedin, "bg-aqua text-navy"],
              ["YouTube", links.youtube, "bg-coral text-cream"],
              ["GitHub", links.github, "bg-mustard text-navy"],
            ].map(([label, href, cls]) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={`pill px-5 py-2.5 text-sm ${cls}`}>
                {label}
              </a>
            ))}
          </div>
        </div>
        <div className="rounded-3xl bg-cream p-6 shadow-[0_10px_0_#f6c453] sm:p-8">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="bg-sky lg:p-8">
      <div className="mx-auto max-w-[1440px] overflow-clip bg-teal lg:rounded-[2.5rem] lg:shadow-[0_40px_80px_-30px_rgb(15_42_54/0.55)]">
        <Nav />
        <main>
          <Hero />
          <Work />
          <Examples />
          <Projects />
          <Experience />
          <Testimonials />
          <Contact />
        </main>
        <footer className="bg-teal-deep py-8">
          <div className={`${wrap} flex flex-wrap justify-between gap-4 text-sm font-semibold text-cream/70`}>
            <span>© {new Date().getFullYear()} Mike Bender · Pennsylvania</span>
            <span>Built in the open on Vercel</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
