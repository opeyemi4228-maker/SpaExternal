import { test } from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown } from "../lib/markdown.js";

test("raw HTML and javascript: links are neutralised", () => {
  const html = renderMarkdown('Hello <script>alert(1)</script>\n\n[x](javascript:alert(1)) <img src=x onerror=alert(1)>');
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(!html.includes("<img src=x"));
});

test("markdown still renders", () => {
  const html = renderMarkdown("## Title\n\n**bold** and [link](/book)");
  assert.match(html, /<h2[^>]*>Title<\/h2>/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /href="\/book"/);
});
