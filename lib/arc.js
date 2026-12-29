import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Marked } from "marked";

// content/arc-raiders is written by a publish script from a private wiki.
// Don't edit those files here: the next publish overwrites them.
const dir = join(process.cwd(), "content", "arc-raiders");

const order = ["README", "tracker", "maps", "loot", "quests", "kits", "weapons", "skills", "arc", "pvp", "patches"];
const labels = { README: "Start", arc: "Machines", pvp: "PvP" };

export const hrefFor = (name) => (name === "README" ? "/arc-raiders" : `/arc-raiders/${name}`);
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[^;]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function listPages() {
  const rank = (n) => (order.includes(n) ? order.indexOf(n) : order.length);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.slice(0, -3))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
    .map((name) => ({ name, href: hrefFor(name), label: labels[name] ?? name[0].toUpperCase() + name.slice(1) }));
}

export function getPage(name) {
  if (!listPages().some((p) => p.name === name)) return null;
  const raw = readFileSync(join(dir, `${name}.md`), "utf8").replace(/\r\n/g, "\n");
  const [, fm, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const get = (k) => fm.match(new RegExp(`^${k}: *(.*)$`, "m"))?.[1] ?? "";
  const toc = [];
  const md = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const id = slug(text);
        if (depth === 2) toc.push({ id, text: text.replace(/<[^>]+>/g, "") });
        return `<h${depth} id="${id}">${text}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens);
        const local = href.match(/^([\w-]+)\.md(#.*)?$/);
        if (local) return `<a href="${hrefFor(local[1])}${local[2] ?? ""}">${text}</a>`;
        return `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
      },
    },
  });
  const html = md
    .parse(body)
    .replaceAll("<table>", '<div class="scroll" tabindex="0"><table>')
    .replaceAll("</table>", "</table></div>")
    .replace(/<td>\[ \]<\/td>/g, '<td><span class="tick" role="img" aria-label="Not done"></span></td>')
    .replace(/<td>\[x\]<\/td>/gi, '<td><span class="tick done" role="img" aria-label="Done">✓</span></td>');
  return { title: get("title"), updated: get("updated"), html, toc };
}
