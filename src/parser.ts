import { Token, TokenType, ASTNode } from "./types";
import { lex } from "./lexer";

export function parse(tokens: Token[]): ASTNode {
  const children: ASTNode[] = [];
  let i = 0;

  while (i < tokens.length) {
    const tok = tokens[i];
    if (tok.type === TokenType.BlankLine) { i++; continue; }
    if (tok.type === TokenType.Heading) { children.push({ type: "Heading", level: tok.level!, children: parseInline(tok.content || "") }); i++; continue; }
    if (tok.type === TokenType.HorizontalRule) { children.push({ type: "HRule" }); i++; continue; }
    if (tok.type === TokenType.CodeBlock) { children.push({ type: "CodeBlock", lang: tok.language || "", code: tok.content || "" }); i++; continue; }
    if (tok.type === TokenType.Blockquote) {
      const innerTokens = lex(tok.content || "");
      const inner = parse(innerTokens);
      children.push({ type: "Blockquote", children: inner.type === "Document" ? inner.children : [inner] });
      i++; continue;
    }
    if (tok.type === TokenType.UnorderedListItem) {
      const items: ASTNode[] = [];
      while (i < tokens.length && tokens[i].type === TokenType.UnorderedListItem) { items.push({ type: "ListItem", children: parseInline(tokens[i].content || "") }); i++; }
      children.push({ type: "UnorderedList", children: items }); continue;
    }
    if (tok.type === TokenType.OrderedListItem) {
      const items: ASTNode[] = [];
      while (i < tokens.length && tokens[i].type === TokenType.OrderedListItem) { items.push({ type: "ListItem", children: parseInline(tokens[i].content || "") }); i++; }
      children.push({ type: "OrderedList", children: items }); continue;
    }
    if (tok.type === TokenType.Paragraph) { children.push({ type: "Paragraph", children: parseInline(tok.content || "") }); i++; continue; }
    i++;
  }
  return { type: "Document", children };
}

export function parseInline(text: string): ASTNode[] {
  const nodes: ASTNode[] = [];
  let i = 0;
  let buf = "";
  const flush = () => { if (buf) { nodes.push({ type: "Text", value: buf }); buf = ""; } };

  while (i < text.length) {
    const ch = text[i];
    if (ch === "\\" && i + 1 < text.length) { buf += text[i + 1]; i += 2; continue; }
    if (ch === "`") { const end = text.indexOf("`", i + 1); if (end !== -1) { flush(); nodes.push({ type: "CodeSpan", code: text.slice(i + 1, end) }); i = end + 1; continue; } }
    if (ch === "!" && text[i + 1] === "[") {
      const ae = text.indexOf("]", i + 2);
      if (ae !== -1 && text[ae + 1] === "(") { const pe = text.indexOf(")", ae + 2); if (pe !== -1) { flush(); nodes.push({ type: "Image", src: text.slice(ae + 2, pe).trim(), alt: text.slice(i + 2, ae) }); i = pe + 1; continue; } }
    }
    if (ch === "[") {
      const be = findClose(text, i, "[", "]");
      if (be !== -1 && text[be + 1] === "(") {
        const pe = text.indexOf(")", be + 2);
        if (pe !== -1) {
          flush();
          const lt = text.slice(i + 1, be); const hp = text.slice(be + 2, pe).trim();
          let href = hp; let title: string | undefined;
          const tm = hp.match(/^(\S+)\s+"([^"]*)"$/); if (tm) { href = tm[1]; title = tm[2]; }
          nodes.push({ type: "Link", href, title, children: parseInline(lt) }); i = pe + 1; continue;
        }
      }
    }
    if (ch === "~" && text[i + 1] === "~") { const end = text.indexOf("~~", i + 2); if (end !== -1) { flush(); nodes.push({ type: "Strikethrough", children: parseInline(text.slice(i + 2, end)) }); i = end + 2; continue; } }
    if (ch === "*" && text[i + 1] === "*" && text[i + 2] === "*") { const end = text.indexOf("***", i + 3); if (end !== -1) { flush(); nodes.push({ type: "BoldItalic", children: parseInline(text.slice(i + 3, end)) }); i = end + 3; continue; } }
    if (ch === "*" && text[i + 1] === "*") { const end = text.indexOf("**", i + 2); if (end !== -1) { flush(); nodes.push({ type: "Bold", children: parseInline(text.slice(i + 2, end)) }); i = end + 2; continue; } }
    if (ch === "*") { const end = text.indexOf("*", i + 1); if (end !== -1) { flush(); nodes.push({ type: "Italic", children: parseInline(text.slice(i + 1, end)) }); i = end + 1; continue; } }
    buf += ch; i++;
  }
  flush();
  return nodes;
}

function findClose(t: string, s: number, o: string, c: string): number {
  let d = 0;
  for (let i = s; i < t.length; i++) { if (t[i] === o) d++; if (t[i] === c) { d--; if (d === 0) return i; } }
  return -1;
}
