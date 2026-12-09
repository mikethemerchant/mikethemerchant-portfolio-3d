import Image from "next/image";
import CircuitCore from "@/components/CircuitCore";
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

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-8";

function SectionHead({ kicker, title, aside }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6 sm:mb-14">
      <div>
        <p className="spaced flex items-center gap-3 text-ember">
          <span className="h-px w-8 bg-ember shadow-[0_0_10px_#ff6b2c]" />
          {kicker}
        </p>
        <h2 className="tech mt-4 text-4xl text-text sm:text-6xl">{title}</h2>
      </div>
      {aside && <p className="max-w-sm text-sm leading-relaxed text-muted">{aside}</p>}
    </div>
  );
}

function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-white/5 bg-steel/75 backdrop-blur-xl">
      <div className={`${wrap} flex h-16 items-center justify-between`}>
        <a href="#top" className="flex items-center gap-3">
          <Image src="/logo.svg" alt="" width={28} height={28} />
          <span className="tech text-lg tracking-[0.12em]">
            Mike<span className="ember-text">The</span>Merchant
          </span>
        </a>
        <nav className="spaced hidden items-center gap-8 text-muted md:flex [&_button]:uppercase">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="transition hover:text-ember">
              {n.label}
            </a>
          ))}
          <ExamplesMenu items={examples} />
          <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="transition hover:text-ember">
            LinkedIn
          </a>
          <a href={links.youtube} target="_blank" rel="noopener noreferrer" className="transition hover:text-ember">
            YouTube
          </a>
        </nav>
        <details className="relative md:hidden">
          <summary className="spaced cursor-pointer list-none rounded-full border border-white/15 px-4 py-2">Menu</summary>
          <div className="absolute right-0 mt-2 flex w-64 flex-col gap-3 rounded-xl border border-white/10 bg-panel p-4 text-sm shadow-2xl">
            {nav.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
            <div className="border-t border-line pt-3">
              <p className="spaced mb-2 text-ember">Examples</p>
              <div className="flex flex-col gap-2.5">
                {examples.map((e) => (
                  <a key={e.href} href={e.href} className="text-text">
                    {e.label}
                  </a>
                ))}
              </div>
            </div>
            <div className="border-t border-line" />
            <a href={links.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            <a href={links.youtube} target="_blank" rel="noopener noreferrer">
              YouTube
            </a>
          </div>
        </details>
      </div>
      <div className="ember-rule opacity-60" />
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="relative pt-24 pb-10 sm:pt-28">
      <div className={wrap}>
        <div className="console dot-grid overflow-hidden p-6 sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-ember/20 blur-[120px]" />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
            <div className="rise">
              <p className="spaced flex items-center gap-3 text-ember">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-ember" />
                </span>
                {hero.kicker}
              </p>
              <h1 className="tech mt-5 text-5xl sm:text-7xl">
                {hero.title[0]}
                <br />
                <span className="ember-text">{hero.title[1]}</span>
              </h1>
              <div className="ember-rule mt-7 w-40" />
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">{hero.lead}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#projects" className="btn-ember spaced rounded-full px-7 py-3.5 !text-[0.78rem]">
                  See the work
                </a>
                <a href="#contact" className="btn-ghost spaced rounded-full px-7 py-3.5 !text-[0.78rem]">
                  Get in touch
                </a>
              </div>
            </div>
            <div className="rise" style={{ animationDelay: "0.15s" }}>
              <CircuitCore />
            </div>
          </div>

          {/* hexagon badges, straight from the design */}
          <div id="work" className="relative mt-12 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-white/5 pt-10 lg:grid-cols-4">
            {capabilities.map((c, i) => (
              <div key={c.title} className="group rise text-center" style={{ animationDelay: `${0.25 + i * 0.08}s` }}>
                <div className="hex-badge mx-auto w-fit">
                  <div className={`hex grid h-20 w-24 place-items-center ${i < 2 ? "bg-gradient-to-b from-[#ff9a4d] to-[#e4501d] text-[#1a0a03]" : "bg-gradient-to-b from-[#2a2d33] to-[#121418] text-ember-hot"}`}>
                    <HexIcon code={c.code} />
                  </div>
                </div>
                <p className="spaced mt-5 text-ember">{c.code}</p>
                <h3 className="tech mt-1 text-2xl">{c.title}</h3>
                <p className="mx-auto mt-3 max-w-[16rem] text-sm leading-relaxed text-muted">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Ring({ value }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 80 80" className="h-16 w-16 shrink-0 -rotate-90 xl:h-20 xl:w-20" aria-hidden>
      <circle cx="40" cy="40" r={r} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="5" />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        stroke="#ff6b2c"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${c * value} ${c}`}
        style={{ filter: "drop-shadow(0 0 6px rgb(255 107 44 / 0.8))" }}
      />
      <circle cx="40" cy="40" r="18" fill="rgb(255 107 44 / 0.12)" />
    </svg>
  );
}

function Stats() {
  return (
    <section className="pb-10">
      <div className={wrap}>
        <div className="console grid gap-px overflow-hidden sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex items-center gap-4 p-6 lg:px-5">
              <Ring value={s.ring ?? 1} />
              <div>
                <p className="tech whitespace-nowrap text-[1.7rem] text-text xl:text-3xl">{s.value}</p>
                <p className="mt-1 text-sm leading-snug text-muted">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Projects() {
  return (
    <section id="projects" className="py-20 sm:py-28">
      <div className={wrap}>
        <SectionHead
          kicker="Built in the open"
          title="Projects."
          aside="Labs, case studies and frameworks. Every one has the code or the story behind it."
        />
        <div className="grid gap-6 md:grid-cols-2">
          {projects.map((p) => (
            <article key={p.slug} className="console ember-card group flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image
                  src={`/projects/${p.slug}.png`}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e0f12] via-transparent to-transparent" />
                {p.status && (
                  <span className="spaced absolute left-4 top-4 rounded-full border border-ember/50 bg-black/70 px-3 py-1 text-ember backdrop-blur">
                    {p.status}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-6 pt-2">
                <h3 className="tech text-3xl">{p.title}</h3>
                <p className="mt-2 font-semibold text-ember-hot">{p.result}</p>
                <p className="mt-3 flex-1 leading-relaxed text-muted">{p.body}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {p.tags.map((t) => (
                    <span key={t} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-muted">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  {p.video && (
                    <a href={p.video} target="_blank" rel="noopener noreferrer" className="btn-ember spaced rounded-full px-5 py-2.5">
                      Watch the video
                    </a>
                  )}
                  <a href={p.repo} target="_blank" rel="noopener noreferrer" className="btn-ghost spaced rounded-full px-5 py-2.5">
                    {p.video ? "Case study" : "See the code"}
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section id="experience" className="py-20 sm:py-28">
      <div className={`${wrap} grid gap-12 lg:grid-cols-[0.8fr_1.2fr]`}>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHead kicker="25 years on the floor" title="Experience." />
          <p className="max-w-sm leading-relaxed text-muted">
            From AS/400 to SAP S/4 and a Unified Namespace: always on the line between the business and the machines.
          </p>
        </div>
        <ol className="relative">
          <span className="absolute left-[11px] top-2 bottom-2 w-px bg-gradient-to-b from-ember via-ember/40 to-transparent shadow-[0_0_10px_#ff6b2c]" />
          {experience.map((e, i) => (
            <li key={e.role + e.when} className="relative pb-6 pl-12 last:pb-0">
              <span className={`hex absolute left-0 top-5 grid h-6 w-6 place-items-center ${i === 0 ? "bg-ember shadow-[0_0_14px_#ff6b2c]" : "bg-[#2a2d33]"}`}>
                <span className={`hex h-3 w-3 ${i === 0 ? "bg-[#1a0a03]" : "bg-ember/70"}`} />
              </span>
              <div className="console ember-card p-5 sm:p-6">
                <p className="spaced text-muted">{e.when}</p>
                <h3 className="tech mt-2 text-2xl sm:text-[1.7rem]">{e.role}</h3>
                <p className="mt-1 text-ember">{e.org}</p>
                {e.note && <p className="mt-3 leading-relaxed text-muted">{e.note}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Testimonials() {
  return (
    <section className="py-16">
      <div className={`${wrap} grid gap-6 md:grid-cols-3`}>
        {testimonials.map((t) => (
          <figure key={t.name} className="console ember-card flex flex-col p-7">
            <span className="tech ember-text text-6xl leading-none">&ldquo;</span>
            <blockquote className="tech mt-2 flex-1 text-2xl text-text">{t.quote}</blockquote>
            <figcaption className="mt-6 flex items-center gap-3 border-t border-white/5 pt-5">
              <Image src={t.image} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover ring-2 ring-ember/60" />
              <span className="text-sm">
                <span className="block font-semibold">{t.name}</span>
                <span className="text-muted">{t.title}</span>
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
    <section id="contact" className="py-20 sm:py-28">
      <div className={wrap}>
        <div className="console dot-grid relative grid gap-12 overflow-hidden p-6 sm:p-10 lg:grid-cols-2 lg:p-12">
          <div className="pointer-events-none absolute -bottom-40 -left-40 h-[30rem] w-[30rem] rounded-full bg-ember/15 blur-[120px]" />
          <div className="relative">
            <SectionHead kicker="Get in touch" title="Let's connect the floor." />
            <p className="max-w-md leading-relaxed text-muted">
              ERP, MES or a Unified Namespace that needs to talk to all of it. Send a note, or find me where I post the work.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {[
                ["LinkedIn", links.linkedin],
                ["YouTube", links.youtube],
                ["GitHub", links.github],
              ].map(([label, href]) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="btn-ghost spaced rounded-full px-5 py-2.5">
                  {label}
                </a>
              ))}
            </div>
          </div>
          <div className="relative rounded-xl border border-white/10 bg-black/40 p-6 backdrop-blur sm:p-8">
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="forge min-h-screen">
      <Nav />
      <main>
        <Hero />
        <Stats />
        <Projects />
        <Experience />
        <Testimonials />
        <Contact />
      </main>
      <footer className="pb-10">
        <div className={wrap}>
          <div className="ember-rule mb-8 opacity-50" />
          <div className="spaced flex flex-wrap justify-between gap-4 text-muted">
            <span>© {new Date().getFullYear()} Mike Bender · Pennsylvania</span>
            <span>Built in the open on Vercel</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
