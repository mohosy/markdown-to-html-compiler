import { LineReader } from "./lineReader.js";
import { parseInline } from "./inlineParser.js";

const HEADING_RE = /^(#{1,6})\s+(.*)$/;
const HR_RE = /^(-{3,}|\*{3,}|_{3,})\s*$/;
const FENCE_RE = /^```(.*)$/;
const BLOCKQUOTE_RE = /^\s*>\s?(.*)$/;
const LIST_ITEM_RE = /^(\s*)([-+*]|\d+[.)])\s+(.*)$/;

function isBlank(line) {
  return line.trim().length === 0;
}

function isHeading(line) {
  return HEADING_RE.test(line);
}

function isHr(line) {
  return HR_RE.test(line.trim());
}

function isFence(line) {
  return FENCE_RE.test(line.trim());
}

function isBlockquote(line) {
  return BLOCKQUOTE_RE.test(line);
}

function parseListMarker(line) {
  const match = LIST_ITEM_RE.exec(line);
  if (!match) {
    return null;
  }
  const indent = match[1].length;
  const marker = match[2];
  const ordered = /\d/.test(marker[0]);
  return {
    indent,
    ordered,
    content: match[3]
  };
}

function isListItem(line) {
  return parseListMarker(line) !== null;
}

function isBlockStart(line) {
  const trimmed = line.trim();
  return (
    isHeading(trimmed) ||
    isHr(trimmed) ||
    isFence(trimmed) ||
    isBlockquote(line) ||
    isListItem(line)
  );
}

function parseHeadingLine(line) {
  const match = HEADING_RE.exec(line);
  return {
    depth: match[1].length,
    text: match[2].trim()
  };
}

function parseFencedCodeBlock(reader) {
  const opening = reader.next();
  const fenceMatch = FENCE_RE.exec(opening.trim());
  const lang = fenceMatch && fenceMatch[1] ? fenceMatch[1].trim() || null : null;
  const lines = [];

  while (!reader.eof()) {
    const line = reader.next();
    if (line.trim().startsWith("```")) {
      break;
    }
    lines.push(line);
  }

  return {
    type: "codeBlock",
    lang,
    value: lines.join("\n")
  };
}

function parseBlockquote(reader) {
  const lines = [];
  while (!reader.eof()) {
    const line = reader.peek();
    const match = BLOCKQUOTE_RE.exec(line);
    if (!match) {
      break;
    }
    reader.next();
    lines.push(match[1]);
  }
  const children = parseBlocks(new LineReader(lines));
  return {
    type: "blockquote",
    children
  };
}

function trimTrailingBlanks(lines) {
  let end = lines.length;
  while (end > 0 && isBlank(lines[end - 1])) {
    end -= 1;
  }
  return lines.slice(0, end);
}

function parseList(reader) {
  const first = parseListMarker(reader.peek());
  const baseIndent = first.indent;
  const ordered = first.ordered;
  const items = [];
  let currentLines = [];

  while (!reader.eof()) {
    const line = reader.peek();
    if (isBlank(line)) {
      reader.next();
      if (currentLines.length) {
        currentLines.push("");
      }
      continue;
    }

    const marker = parseListMarker(line);
    if (marker) {
      if (marker.indent < baseIndent) {
        break;
      }
      if (marker.indent === baseIndent) {
        if (currentLines.length) {
          items.push(buildListItem(currentLines));
          currentLines = [];
        }
        reader.next();
        currentLines.push(marker.content);
        continue;
      }
      reader.next();
      currentLines.push(line.slice(baseIndent + 2));
      continue;
    }

    const indent = line.match(/^\s*/)[0].length;
    if (indent <= baseIndent) {
      break;
    }
    reader.next();
    currentLines.push(line.slice(baseIndent + 2));
  }

  if (currentLines.length) {
    items.push(buildListItem(currentLines));
  }

  return {
    type: "list",
    ordered,
    items
  };
}

function buildListItem(lines) {
  const cleaned = trimTrailingBlanks(lines);
  const children = parseBlocks(new LineReader(cleaned));
  return {
    type: "listItem",
    children
  };
}

function parseParagraph(reader) {
  const lines = [];
  while (!reader.eof()) {
    const line = reader.peek();
    if (isBlank(line) || isBlockStart(line)) {
      break;
    }
    reader.next();
    lines.push(line.trim());
  }
  const text = lines.join(" ");
  return {
    type: "paragraph",
    children: parseInline(text)
  };
}

export function parseBlocks(reader) {
  const nodes = [];

  while (!reader.eof()) {
    const line = reader.peek();

    if (isBlank(line)) {
      reader.next();
      continue;
    }

    if (isFence(line)) {
      nodes.push(parseFencedCodeBlock(reader));
      continue;
    }

    if (isHeading(line.trim())) {
      const { depth, text } = parseHeadingLine(reader.next().trim());
      nodes.push({
        type: "heading",
        depth,
        children: parseInline(text)
      });
      continue;
    }

    if (isHr(line.trim())) {
      reader.next();
      nodes.push({ type: "hr" });
      continue;
    }

    if (isBlockquote(line)) {
      nodes.push(parseBlockquote(reader));
      continue;
    }

    if (isListItem(line)) {
      nodes.push(parseList(reader));
      continue;
    }

    nodes.push(parseParagraph(reader));
  }

  return nodes;
}

export function parseMarkdown(markdown) {
  const normalized = markdown.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const reader = new LineReader(lines);
  return {
    type: "document",
    children: parseBlocks(reader)
  };
}
