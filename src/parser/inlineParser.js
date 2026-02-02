function mergeAdjacentText(nodes) {
  const merged = [];
  for (const node of nodes) {
    const last = merged[merged.length - 1];
    if (last && last.type === "text" && node.type === "text") {
      last.value += node.value;
    } else {
      merged.push(node);
    }
  }
  return merged;
}

function tryParseLink(text, start) {
  const closeBracket = text.indexOf("]", start + 1);
  if (closeBracket === -1) {
    return null;
  }
  if (text[closeBracket + 1] !== "(") {
    return null;
  }
  const closeParen = text.indexOf(")", closeBracket + 2);
  if (closeParen === -1) {
    return null;
  }
  const label = text.slice(start + 1, closeBracket);
  const url = text.slice(closeBracket + 2, closeParen).trim();
  if (!url) {
    return null;
  }
  return {
    node: {
      type: "link",
      url,
      children: parseInline(label)
    },
    nextIndex: closeParen + 1
  };
}

function tryParseEmphasis(text, start) {
  const marker = text[start];
  const isDouble = text[start + 1] === marker;
  const token = isDouble ? marker + marker : marker;
  const close = text.indexOf(token, start + token.length);
  if (close === -1) {
    return null;
  }
  const inner = text.slice(start + token.length, close);
  if (!inner) {
    return null;
  }
  return {
    node: {
      type: isDouble ? "strong" : "emphasis",
      children: parseInline(inner)
    },
    nextIndex: close + token.length
  };
}

export function parseInline(text) {
  const nodes = [];
  let buffer = "";
  let i = 0;

  const pushText = () => {
    if (buffer) {
      nodes.push({ type: "text", value: buffer });
      buffer = "";
    }
  };

  while (i < text.length) {
    const ch = text[i];

    if (ch === "\\") {
      if (i + 1 < text.length) {
        buffer += text[i + 1];
        i += 2;
      } else {
        buffer += ch;
        i += 1;
      }
      continue;
    }

    if (ch === "\n") {
      pushText();
      nodes.push({ type: "linebreak" });
      i += 1;
      continue;
    }

    if (ch === "`") {
      const close = text.indexOf("`", i + 1);
      if (close !== -1) {
        pushText();
        nodes.push({
          type: "code",
          value: text.slice(i + 1, close)
        });
        i = close + 1;
        continue;
      }
    }

    if (ch === "[") {
      const link = tryParseLink(text, i);
      if (link) {
        pushText();
        nodes.push(link.node);
        i = link.nextIndex;
        continue;
      }
    }

    if (ch === "*" || ch === "_") {
      const emphasis = tryParseEmphasis(text, i);
      if (emphasis) {
        pushText();
        nodes.push(emphasis.node);
        i = emphasis.nextIndex;
        continue;
      }
    }

    buffer += ch;
    i += 1;
  }

  pushText();
  return mergeAdjacentText(nodes);
}
