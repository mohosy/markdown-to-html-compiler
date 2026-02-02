import { Token, TokenType } from "./types";

export function lex(input: string): Token[] {
  const lines = input.split("\n");
  const tokens: Token[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*$/.test(line)) { tokens.push({ type: TokenType.BlankLine, raw: line }); i++; continue; }

    const fenceMatch = line.match(/^(`{3,}|~{3,})\s*(.*)/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const language = fenceMatch[2].trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith(fence)) { codeLines.push(lines[i]); i++; }
      if (i < lines.length) i++;
      tokens.push({ type: TokenType.CodeBlock, raw: line, language, content: codeLines.join("\n") });
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.*)/);
    if (headingMatch) {
      tokens.push({ type: TokenType.Heading, raw: line, level: headingMatch[1].length, content: headingMatch[2].replace(/\s+#+\s*$/, "") });
      i++; continue;
    }

    if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line)) { tokens.push({ type: TokenType.HorizontalRule, raw: line }); i++; continue; }

    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { quoteLines.push(lines[i].replace(/^>\s?/, "")); i++; }
      tokens.push({ type: TokenType.Blockquote, raw: quoteLines.join("\n"), content: quoteLines.join("\n") });
      continue;
    }

    const ulMatch = line.match(/^(\s*)[-*+]\s+(.*)/);
    if (ulMatch) { tokens.push({ type: TokenType.UnorderedListItem, raw: line, content: ulMatch[2] }); i++; continue; }

    const olMatch = line.match(/^(\s*)(\d+)\.\s+(.*)/);
    if (olMatch) { tokens.push({ type: TokenType.OrderedListItem, raw: line, content: olMatch[3], start: parseInt(olMatch[2], 10) }); i++; continue; }

    const paraLines: string[] = [line]; i++;
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,6}\s|`{3,}|~{3,}|>\s?|[-*+]\s|\d+\.\s|(\*{3,}|-{3,}|_{3,})\s*$)/.test(lines[i])) {
      paraLines.push(lines[i]); i++;
    }
    tokens.push({ type: TokenType.Paragraph, raw: paraLines.join("\n"), content: paraLines.join("\n") });
  }
  return tokens;
}
