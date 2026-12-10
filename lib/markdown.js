/**
 * Markdown for blog posts and CMS pages. Raw HTML in the source is ESCAPED, not
 * rendered — content comes from staff accounts, and a compromised editor login
 * must not be able to plant script on the public site.
 */
import { Marked } from "marked";

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html({ text }) {
      return escape(text);
    },
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const safe = /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? href : "#";
      const external = /^https?:/i.test(safe) && !safe.includes("rejuvenatingspa");
      return `<a href="${escape(safe)}"${title ? ` title="${escape(title)}"` : ""}${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${text}</a>`;
    },
    image({ href, title, text }) {
      if (!/^(https?:|\/)/i.test(href)) return "";
      return `<figure><img src="${escape(href)}" alt="${escape(text ?? "")}" loading="lazy" />${title ? `<figcaption>${escape(title)}</figcaption>` : ""}</figure>`;
    },
  },
});

export function renderMarkdown(src = "") {
  return marked.parse(src);
}

export function readingMinutes(src = "") {
  return Math.max(1, Math.round(src.split(/\s+/).length / 220));
}

/** Headings for an on-page table of contents. */
export function headings(src = "") {
  return [...src.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim());
}
