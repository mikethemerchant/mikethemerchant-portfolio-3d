import Image from "next/image";
import UnsDiagram from "@/components/UnsDiagram";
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

function SectionHead({ kicker, title, dark = true }) {
  return (
    <div className="mb-10 sm:mb-14">
      <p className="kicker">{kicker}</p>
      <h2 className={`display mt-3 text-4xl sm:text-6xl ${dark ? "text-text" : "text-ink"}`}>{title}</h2>
    </div>
  );
}

function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-line/60 bg-ink/85 backdrop-blur">
      <div className={`${wrap} flex h-16 items-center justify-between`}>
        <a href="#top" className="flex items-center gap-3">
          <Image src="/logo.svg" alt="" width={28} height={28} />
          <span className="display text-xl">
            Mike<span className="text-accent">The</span>Merchant
          </span>
        </a>
        <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className="hover:text-text">
              {n.label}
            </a>
          ))}
          <ExamplesMenu items={examples} />
          <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-text">
            LinkedIn
          </a>
          <a href={links.youtube} target="_blank" rel="noopener noreferrer" className="hover:text-text">
            YouTube
          </a>
        </nav>
        <details className="relative md:hidden">
          <summary className="cursor-pointer list-none rounded-md border border-line px-3 py-1.5 text-sm">Menu</summary>
          <div className="absolute right-0 mt-2 flex w-60 flex-col gap-3 rounded-md border border-line bg-panel p-4 text-sm">
            {nav.map((n) => (
              <a key={n.href} href={n.href}>
                {n.label}
              </a>
            ))}
            <div className="border-t border-line pt-3">
              <p className="kicker mb-2 text-[0.7rem]">Examples</p>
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
    </header>
  );
}

function Hero() {
  return (
    <section id="top" className="grid-bg relative overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-24">
      <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]`}>
        <div>
          <p className="kicker">{hero.kicker}</p>
          <h1 className="display mt-4 text-6xl sm:text-8xl">
            {hero.title[0]}
            <br />
            <span className="text-accent">{hero.title[1]}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{hero.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#projects" className="rounded-md bg-accent px-6 py-3 font-semibold text-ink hover:brightness-110">
              See the work
            </a>
            <a href="#contact" className="rounded-md border border-line px-6 py-3 font-semibold hover:border-text">
              Get in touch
            </a>
          </div>
        </div>
        <UnsDiagram />
      </div>
    </section>
  );
}

function Stats() {
  return (
    <section className="border-y border-line bg-panel">
      <div className={`${wrap} grid grid-cols-2 gap-px lg:grid-cols-4`}>
        {stats.map((s) => (
          <div key={s.label} className="py-8 pr-4">
            <p className="display text-4xl text-accent sm:text-5xl">{s.value}</p>
            <p className="mt-2 max-w-[14rem] text-sm text-muted">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Work() {
  return (
    <section id="work" className="py-20 sm:py-28">
      <div className={wrap}>
        <SectionHead kicker="What I do" title="Four layers, one picture." />
        <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((c) => (
            <div key={c.title} className="bg-ink p-6">
              <p className="font-mono text-xs text-accent">{c.code}</p>
              <h3 className="display mt-4 text-2xl">{c.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{c.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Projects() {
  return (
    <section id="projects" className="bg-paper py-20 text-ink sm:py-28">
      <div className={wrap}>
        <SectionHead kicker="Built in the open" title="Projects." dark={false} />
        <div className="grid gap-8 md:grid-cols-2">
          {projects.map((p) => (
            <article key={p.slug} className="flex flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-black/5">
              <div className="relative aspect-[16/9]">
                <Image src={`/projects/${p.slug}.png`} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="display text-3xl">{p.title}</h3>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-amber-700">
                  {p.result}
                  {p.status && (
                    <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs text-accent">{p.status}</span>
                  )}
                </p>
                <p className="mt-3 flex-1 leading-relaxed text-paper-muted">{p.body}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {p.tags.map((t) => (
                    <span key={t} className="rounded-full bg-paper px-3 py-1 text-xs text-paper-muted">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="mt-5 flex gap-5 text-sm font-semibold">
                  {p.video && (
                    <a href={p.video} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-accent decoration-2 underline-offset-4">
                      Watch the video
                    </a>
                  )}
                  <a href={p.repo} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-accent decoration-2 underline-offset-4">
                    {p.video ? "Read the case study" : "See the code"}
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
      <div className={wrap}>
        <SectionHead kicker="25 years on the floor" title="Experience." />
        <ol className="border-l border-line">
          {experience.map((e) => (
            <li key={e.role + e.when} className="relative pb-10 pl-8 last:pb-0">
              <span className="absolute -left-[5px] top-2 h-2.5 w-2.5 rounded-full bg-accent" />
              <p className="text-sm text-muted">{e.when}</p>
              <h3 className="display mt-1 text-2xl sm:text-3xl">{e.role}</h3>
              <p className="text-accent">{e.org}</p>
              {e.note && <p className="mt-2 max-w-3xl leading-relaxed text-muted">{e.note}</p>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Testimonials() {
  return (
    <section className="border-y border-line bg-panel py-20 sm:py-24">
      <div className={`${wrap} grid gap-10 md:grid-cols-3`}>
        {testimonials.map((t) => (
          <figure key={t.name}>
            <blockquote className="display text-3xl text-text">&ldquo;{t.quote}&rdquo;</blockquote>
            <figcaption className="mt-5 flex items-center gap-3">
              <Image src={t.image} alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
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
      <div className={`${wrap} grid gap-12 lg:grid-cols-2`}>
        <div>
          <SectionHead kicker="Get in touch" title="Let's connect the floor." />
          <p className="max-w-md leading-relaxed text-muted">
            ERP, MES or a Unified Namespace that needs to talk to all of it. Send a note, or find me where I post the work.
          </p>
          <div className="mt-6 flex gap-5 text-sm font-semibold">
            <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className="underline decoration-accent decoration-2 underline-offset-4">
              LinkedIn
            </a>
            <a href={links.youtube} target="_blank" rel="noopener noreferrer" className="underline decoration-accent decoration-2 underline-offset-4">
              YouTube
            </a>
            <a href={links.github} target="_blank" rel="noopener noreferrer" className="underline decoration-accent decoration-2 underline-offset-4">
              GitHub
            </a>
          </div>
        </div>
        <div className="rounded-lg border border-line bg-panel p-6 sm:p-8">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Stats />
        <Work />
        <Projects />
        <Experience />
        <Testimonials />
        <Contact />
      </main>
      <footer className="border-t border-line py-8">
        <div className={`${wrap} flex flex-wrap justify-between gap-4 text-sm text-muted`}>
          <span>© {new Date().getFullYear()} Mike Bender · Pennsylvania</span>
          <span>Built in the open on Vercel</span>
        </div>
      </footer>
    </>
  );
}
