import Image from "next/image";
import Link from "next/link";
import Trusses from "@/components/Trusses";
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

function Centered({ eyebrow, children, dark = false }) {
  return (
    <div className="mx-auto mb-14 max-w-2xl text-center sm:mb-20">
      <span className={`rule mx-auto ${dark ? "text-white/70" : "text-coal"}`} />
      {eyebrow && <p className={`eyebrow mt-6 ${dark ? "text-white/50" : "text-ash"}`}>{eyebrow}</p>}
      <h2 className={`head mt-3 text-3xl sm:text-4xl ${dark ? "text-white" : "text-coal"}`}>{children}</h2>
    </div>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-30 bg-coal/90 backdrop-blur">
      <div className={`${wrap} flex h-16 items-center justify-between`}>
        <a href="#top" className="flex items-center gap-2.5">
          <Image src="/logo.svg" alt="" width={26} height={26} />
          <span className="head text-[0.95rem] tracking-[0.08em] text-white">
            Mike<span className="text-cyan">The</span>Merchant
          </span>
        </a>
        <nav className="eyebrow hidden items-center gap-8 text-white/60 md:flex [&_button]:uppercase [&_button]:tracking-[0.24em]">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="transition hover:text-white">
              {n.label}
            </a>
          ))}
          <ExamplesMenu items={examples} />
          <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="transition hover:text-white">
            LinkedIn
          </a>
        </nav>
        <details className="relative md:hidden">
          <summary className="btn cursor-pointer list-none border border-white/25 !px-4 !py-2 text-white">Menu</summary>
          <div className="absolute right-0 mt-3 flex w-64 flex-col gap-3 border-t-2 border-signal bg-white p-4 text-sm font-semibold text-coal shadow-2xl">
            {nav.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
            <div className="border-t border-black/10 pt-3">
              <p className="eyebrow mb-2 text-signal">Examples</p>
              <div className="flex flex-col gap-2.5">
                {examples.map((e) => (
                  <a key={e.href} href={e.href}>
                    {e.label}
                    {e.isNew && <span className="ml-2 bg-signal px-1.5 py-0.5 text-[0.6rem] text-white">NEW</span>}
                  </a>
                ))}
              </div>
            </div>
            <div className="border-t border-black/10" />
            <a href={links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a href={links.youtube} target="_blank" rel="noopener noreferrer">YouTube</a>
          </div>
        </details>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-coal">
      <Trusses />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-coal via-coal/60 to-transparent" />
      <div className={`${wrap} relative grid min-h-[36rem] items-end lg:min-h-[40rem] lg:grid-cols-2`}>
        <div className="riseup relative z-10 self-center pt-16 pb-6 lg:pb-16">
          <p className="eyebrow text-white/55">{hero.kicker}</p>
          <h1 className="head mt-5 text-5xl text-white sm:text-6xl">
            {hero.title[0]}
            <br />
            {hero.title[1]}
          </h1>
          <p className="mt-7 max-w-md leading-relaxed text-white/65">{hero.lead}</p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <a href="#projects" className="btn bg-white text-coal hover:bg-fog">
              See the work
            </a>
            <a href="#contact" className="eyebrow border-b border-white/30 pb-1 text-white/80 transition hover:border-white hover:text-white">
              Get in touch
            </a>
          </div>
        </div>
        <div className="relative -mx-5 flex h-[24rem] items-end justify-center sm:h-[30rem] lg:mx-0 lg:h-full lg:min-h-[40rem]">
          <Image
            src="/people/mike-mono.webp"
            alt="Mike Bender"
            width={900}
            height={976}
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="riseup h-full w-auto max-w-none object-contain object-bottom lg:absolute lg:bottom-0 lg:left-1/2 lg:h-[94%] lg:-translate-x-1/2"
            style={{ animationDelay: "0.15s" }}
          />
        </div>
      </div>
    </section>
  );
}

function Work() {
  const feat = projects[0];
  return (
    <section id="work" className="bg-white py-24 sm:py-32">
      <div className={wrap}>
        <Centered eyebrow="What I do">One live picture of the factory, from the plant floor to the top floor.</Centered>
        <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div className="group">
            <div className="relative aspect-[16/10] overflow-hidden bg-coal">
              <Image src={`/projects/${feat.slug}.png`} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="mono-img object-cover" />
            </div>
            <p className="eyebrow mt-6 text-ash">Featured build</p>
            <h3 className="head mt-2 text-xl text-coal">{feat.title}</h3>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ash">{feat.body}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={feat.repo} target="_blank" rel="noopener noreferrer" className="btn bg-coal text-white hover:bg-slate">
                See the code
              </a>
              <a href="#projects" className="btn bg-coal text-white hover:bg-slate">
                All projects
              </a>
            </div>
          </div>
          <div className="grid content-start gap-x-10 gap-y-12 sm:grid-cols-2">
            {capabilities.map((c) => (
              <div key={c.title}>
                <div className="flex items-center gap-3 text-coal">
                  <HexIcon code={c.code} />
                  <span className="eyebrow text-ash">{c.code}</span>
                </div>
                <h3 className="head mt-4 text-base text-coal">{c.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ash">{c.body}</p>
                <span className="mt-5 block h-px w-12 bg-coal/25" />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-24 grid border-y border-black/10 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`py-8 sm:px-6 ${i ? "lg:border-l lg:border-black/10" : "sm:pl-0"}`}>
              <p className="head text-3xl text-coal">{s.value}</p>
              <p className="mt-2 text-sm leading-relaxed text-ash">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Examples() {
  return (
    <section id="examples" className="bg-fog py-24 sm:py-28">
      <div className={wrap}>
        <Centered eyebrow="Live on this site">Play the examples.</Centered>
        <div className="grid gap-px bg-black/10 sm:grid-cols-2 lg:grid-cols-5">
          {examples.map((e) => (
            <Link key={e.href} href={e.href} className={`group relative flex flex-col p-7 transition ${e.isNew ? "bg-coal text-white" : "bg-white text-coal hover:bg-coal hover:text-white"}`}>
              {e.isNew && <span className="eyebrow absolute top-0 right-0 bg-signal px-2.5 py-1.5 text-white">New</span>}
              <h3 className="head mt-6 text-lg">{e.label}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed opacity-65">{e.blurb}</p>
              <span className={`eyebrow mt-7 flex items-center gap-2 ${e.isNew ? "text-signal" : ""}`}>
                {e.isNew ? "Play now" : "Open"}
                <span className="transition group-hover:translate-x-1">→</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Projects() {
  return (
    <section id="projects" className="bg-white py-24 sm:py-32">
      <div className={wrap}>
        <Centered eyebrow="Built in the open">Projects.</Centered>
        <div className="grid gap-x-10 gap-y-16 md:grid-cols-2">
          {projects.map((p) => (
            <article key={p.slug} className="group flex flex-col">
              <div className="relative aspect-[16/9] overflow-hidden bg-coal">
                <Image src={`/projects/${p.slug}.png`} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="mono-img object-cover transition duration-700 group-hover:scale-[1.03]" />
                {p.status && <span className="eyebrow absolute top-0 left-0 bg-white px-3 py-1.5 text-coal">{p.status}</span>}
              </div>
              <h3 className="head mt-6 text-xl text-coal">{p.title}</h3>
              <p className="mt-2 text-sm font-semibold text-signal">{p.result}</p>
              <p className="mt-3 flex-1 leading-relaxed text-ash">{p.body}</p>
              <p className="eyebrow mt-5 text-ash/80">{p.tags.join("  ·  ")}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {p.video && (
                  <a href={p.video} target="_blank" rel="noopener noreferrer" className="btn bg-coal text-white hover:bg-slate">
                    Watch the video
                  </a>
                )}
                <a href={p.repo} target="_blank" rel="noopener noreferrer" className="btn border border-coal/25 text-coal hover:border-coal">
                  {p.video ? "Case study" : "See the code"}
                </a>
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
    <section id="experience" className="relative overflow-hidden bg-coal py-24 text-white sm:py-32">
      {/* the mockup's slate-blue shaft of light */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_10%,rgb(70_98_122/0.55)_30%,rgb(43_58_71/0.25)_48%,transparent_62%)]" />
      <div className={`${wrap} relative grid gap-16 lg:grid-cols-2`}>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <span className="rule text-white/70" />
          <p className="eyebrow mt-6 text-white/50">25 years on the floor</p>
          <h2 className="head mt-3 text-3xl sm:text-4xl">
            From AS/400
            <br />
            to a Unified Namespace.
          </h2>
          <p className="mt-6 max-w-md leading-relaxed text-white/60">
            Always on the line between the business and the machines: ERP, MES, the shop floor and the people who run it.
          </p>
          <a href="#contact" className="btn mt-10 bg-signal text-white hover:bg-[#e2563a]">
            Work with me
          </a>
        </div>
        <ol className="space-y-9">
          {experience.map((e, i) => (
            <li key={e.role + e.when} className="grid grid-cols-[2.25rem_1fr] gap-4">
              <span className={`mt-1 grid h-9 w-9 place-items-center border ${i === 0 ? "border-signal text-signal" : "border-white/20 text-white/60"}`}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                  {i === 0 ? <path d="M12 3v18M3 12h18" /> : <path d="M5 12h14M13 6l6 6-6 6" />}
                </svg>
              </span>
              <div className="border-b border-white/10 pb-8">
                <p className="eyebrow text-white/45">{e.when}</p>
                <h3 className="head mt-2 text-lg">{e.role}</h3>
                <p className="mt-1 text-sm text-cyan">{e.org}</p>
                {e.note && <p className="mt-3 text-sm leading-relaxed text-white/60">{e.note}</p>}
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
    <section className="bg-white py-24 sm:py-28">
      <div className={wrap}>
        <Centered eyebrow="In their words">What people say.</Centered>
        <div className="grid gap-12 md:grid-cols-3">
          {testimonials.map((t) => (
            <figure key={t.name} className="flex flex-col border-t-2 border-coal pt-8">
              <blockquote className="head flex-1 text-xl text-coal">&ldquo;{t.quote}&rdquo;</blockquote>
              <figcaption className="mt-8 flex items-center gap-4">
                <Image src={t.image} alt="" width={48} height={48} className="h-12 w-12 object-cover grayscale" />
                <span className="text-sm">
                  <span className="block font-bold text-coal">{t.name}</span>
                  <span className="text-ash">{t.title}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="relative overflow-hidden bg-char py-24 text-white sm:py-32">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(245deg,transparent_25%,rgb(70_98_122/0.35)_45%,transparent_65%)]" />
      <div className={`${wrap} relative grid gap-16 lg:grid-cols-2`}>
        <div>
          <span className="rule text-white/70" />
          <p className="eyebrow mt-6 text-white/50">Get in touch</p>
          <h2 className="head mt-3 text-3xl sm:text-4xl">Let&apos;s connect the floor.</h2>
          <p className="mt-6 max-w-md leading-relaxed text-white/60">
            ERP, MES or a Unified Namespace that needs to talk to all of it. Send a note, or find me where I post the work.
          </p>
          <div className="eyebrow mt-10 flex flex-wrap gap-8 text-white/70">
            {[
              ["LinkedIn", links.linkedin],
              ["YouTube", links.youtube],
              ["GitHub", links.github],
            ].map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="border-b border-white/25 pb-1 transition hover:border-white hover:text-white">
                {label}
              </a>
            ))}
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="bg-coal">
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
      <footer className="bg-coal py-8">
        <div className={`${wrap} eyebrow flex flex-wrap justify-between gap-4 text-white/45`}>
          <span>© {new Date().getFullYear()} Mike Bender · Pennsylvania</span>
          <span>Built in the open on Vercel</span>
        </div>
      </footer>
    </div>
  );
}
