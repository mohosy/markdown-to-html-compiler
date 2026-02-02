import { parseMarkdown } from "./parser/blockParser.js";
import { renderHtml } from "./renderer/htmlRenderer.js";

export function compileMarkdown(markdown) {
  const ast = parseMarkdown(markdown);
  const html = renderHtml(ast);
  return { ast, html };
}

export { parseMarkdown } from "./parser/blockParser.js";
export { renderHtml } from "./renderer/htmlRenderer.js";
