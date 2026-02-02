import { escapeHtml, escapeHtmlAttr } from "../utils/escape.js";

function renderInline(nodes) {
  return nodes.map(renderInlineNode).join("");
}

function renderInlineNode(node) {
  switch (node.type) {
    case "text":
      return escapeHtml(node.value);
    case "emphasis":
      return `<em>${renderInline(node.children)}</em>`;
    case "strong":
      return `<strong>${renderInline(node.children)}</strong>`;
    case "code":
      return `<code>${escapeHtml(node.value)}</code>`;
    case "link":
      return `<a href="${escapeHtmlAttr(node.url)}">${renderInline(node.children)}</a>`;
    case "linebreak":
      return "<br />";
    default:
      return "";
  }
}

function renderBlock(node) {
  switch (node.type) {
    case "heading":
      return `<h${node.depth}>${renderInline(node.children)}</h${node.depth}>`;
    case "paragraph":
      return `<p>${renderInline(node.children)}</p>`;
    case "list": {
      const tag = node.ordered ? "ol" : "ul";
      const items = node.items.map(renderBlock).join("\n");
      return `<${tag}>\n${items}\n</${tag}>`;
    }
    case "listItem": {
      const content = node.children.map(renderBlock).join("\n");
      return `<li>${content}</li>`;
    }
    case "blockquote": {
      const body = node.children.map(renderBlock).join("\n");
      return `<blockquote>\n${body}\n</blockquote>`;
    }
    case "codeBlock": {
      const className = node.lang ? ` class="language-${escapeHtmlAttr(node.lang)}"` : "";
      return `<pre><code${className}>${escapeHtml(node.value)}</code></pre>`;
    }
    case "hr":
      return "<hr />";
    default:
      return "";
  }
}

export function renderHtml(ast) {
  return ast.children.map(renderBlock).join("\n\n");
}
