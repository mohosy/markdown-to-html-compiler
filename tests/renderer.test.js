import test from "node:test";
import assert from "node:assert/strict";
import { parseMarkdown } from "../src/parser/blockParser.js";
import { renderHtml } from "../src/renderer/htmlRenderer.js";

test("renders emphasis, strong, and links", () => {
  const markdown = "A *bold* word and **strong** text with a [link](https://example.com).";
  const html = renderHtml(parseMarkdown(markdown));
  assert.ok(html.includes("<em>bold</em>"));
  assert.ok(html.includes("<strong>strong</strong>"));
  assert.ok(html.includes("<a href=\"https://example.com\">link</a>"));
});

test("renders blockquotes", () => {
  const markdown = "> quoted\n> line";
  const html = renderHtml(parseMarkdown(markdown));
  assert.ok(html.includes("<blockquote>"));
  assert.ok(html.includes("quoted"));
});
