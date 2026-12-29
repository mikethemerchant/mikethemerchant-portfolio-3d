import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPage, hrefFor, listPages } from "@/lib/arc";
import "../arc.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return listPages().map(({ name }) => ({ page: name === "README" ? [] : [name] }));
}

const nameOf = (page) => (page?.length ? page.join("/") : "README");

export async function generateMetadata({ params }) {
  const name = nameOf((await params).page);
  const page = getPage(name);
  if (!page) return {};
  const title = name === "README" ? "ARC Raiders field guide" : page.title;
  const description = "Maps, loot, weapons, quests and a duo farming build for ARC Raiders.";
  return {
    title: `${title} | MikeTheMerchant`,
    description,
    robots: { index: false }, // shared by link, not meant for search results
    openGraph: { title, description, url: hrefFor(name) },
  };
}

export default async function ArcPage({ params }) {
  const name = nameOf((await params).page);
  const page = getPage(name);
  if (!page) notFound();
  return (
    <div className="min-h-screen bg-coal text-white/80">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-coal/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2.5" aria-label="MikeTheMerchant home">
            <Image src="/logo.svg" alt="" width={24} height={24} />
            <span className="head text-sm tracking-[0.08em] text-white">
              Mike<span className="text-cyan">The</span>Merchant
            </span>
          </Link>
          <span className="eyebrow text-white/60">ARC Raiders</span>
        </div>
        <nav aria-label="ARC Raiders pages" className="arc-tabs mx-auto w-full max-w-5xl px-3">
          {listPages().map((p) => (
            <Link key={p.name} href={p.href} aria-current={p.name === name ? "page" : undefined}>
              {p.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl px-5 pb-20 pt-8">
        <p className="mb-3 text-sm text-white/60">Updated {page.updated}</p>
        {page.toc.length > 2 && (
          <details className="arc-toc">
            <summary>On this page</summary>
            <ul>
              {page.toc.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} dangerouslySetInnerHTML={{ __html: t.text }} />
                </li>
              ))}
            </ul>
          </details>
        )}
        <article className="arc-doc" dangerouslySetInnerHTML={{ __html: page.html }} />
        <footer className="mt-14 border-t border-white/15 pt-5 text-sm text-white/60">
          Personal notes, compiled mostly from arcraiders.wiki, coe.gg and allthings.how. Unofficial, and not affiliated with Embark Studios.
        </footer>
      </main>
    </div>
  );
}
