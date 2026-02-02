import test from "node:test";
import assert from "node:assert/strict";
import { parseMarkdown } from "../src/parser/blockParser.js";

test("parses headings with inline text", () => {
  const ast = parseMarkdown("# Hello World");
  assert.equal(ast.children[0].type, "heading");
  assert.equal(ast.children[0].depth, 1);
  assert.equal(ast.children[0].children[0].value, "Hello World");
});

test("parses nested lists", () => {
  const markdown = "- One\n  - Two\n- Three";
  const ast = parseMarkdown(markdown);
  const list = ast.children[0];
  assert.equal(list.type, "list");
  assert.equal(list.items.length, 2);
  const nestedList = list.items[0].children[1];
  assert.equal(nestedList.type, "list");
  assert.equal(nestedList.items[0].children[0].children[0].value, "Two");
});

test("parses fenced code blocks", () => {
  const markdown = "```js\nconst x = 1;\n```";
  const ast = parseMarkdown(markdown);
  const code = ast.children[0];
  assert.equal(code.type, "codeBlock");
  assert.equal(code.lang, "js");
  assert.equal(code.value.trim(), "const x = 1;");
});
