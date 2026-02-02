import { ASTNode } from "./types";

function esc(t: string): string { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function rc(c: ASTNode[]): string { return c.map(rn).join(""); }

function rn(n: ASTNode): string {
  switch (n.type) {
    case "Document": return rc(n.children);
    case "Heading": return `<h${n.level}>${rc(n.children)}</h${n.level}>\n`;
    case "Paragraph": return `<p>${rc(n.children)}</p>\n`;
    case "Blockquote": return `<blockquote>\n${rc(n.children)}</blockquote>\n`;
    case "UnorderedList": return `<ul>\n${rc(n.children)}</ul>\n`;
    case "OrderedList": return `<ol>\n${rc(n.children)}</ol>\n`;
    case "ListItem": return `<li>${rc(n.children)}</li>\n`;
    case "CodeBlock": { const a = n.lang ? ` class="language-${esc(n.lang)}"` : ""; return `<pre><code${a}>${esc(n.code)}</code></pre>\n`; }
    case "HRule": return "<hr>\n";
    case "Text": return esc(n.value);
    case "Bold": return `<strong>${rc(n.children)}</strong>`;
    case "Italic": return `<em>${rc(n.children)}</em>`;
    case "BoldItalic": return `<strong><em>${rc(n.children)}</em></strong>`;
    case "CodeSpan": return `<code>${esc(n.code)}</code>`;
    case "Link": { const t = n.title ? ` title="${esc(n.title)}"` : ""; return `<a href="${esc(n.href)}"${t}>${rc(n.children)}</a>`; }
    case "Image": return `<img src="${esc(n.src)}" alt="${esc(n.alt)}">`;
    case "Strikethrough": return `<del>${rc(n.children)}</del>`;
    default: return "";
  }
}

export function generate(ast: ASTNode): string { return rn(ast); }
