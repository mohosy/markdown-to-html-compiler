# Markdown-to-HTML Compiler

![Language](https://img.shields.io/badge/language-JavaScript-f7df1e)
![Runtime](https://img.shields.io/badge/runtime-Node.js%2018%2B-3c873a)
![License](https://img.shields.io/badge/license-MIT-blue)

A hand-rolled Markdown compiler that turns raw `.md` into HTML through a clean AST pipeline. It is dependency-free, deterministic, and intentionally designed to demonstrate parsing, tree construction, and rendering in a way that looks like production tooling.

![Demo](docs/demo.svg)

## Why This Is Cool
- **Compiler-style architecture**: tokenizer-free block/inline parsing into an AST, then a renderer pass.
- **Real-world Markdown features**: headings, lists (including nesting), blockquotes, fenced code blocks, emphasis, inline code, and links.
- **Predictable performance**: single-pass line reader and linear inline scanning.
- **Zero runtime dependencies**: just Node.js.

## Features
- `#` through `######` headings
- Paragraphs and horizontal rules
- Ordered and unordered lists with nesting
- Blockquotes parsed as nested documents
- Fenced code blocks with language tags
- Inline emphasis (`*`/`_`), strong (`**`/`__`), links, and code spans

## Architecture
The pipeline mirrors a compiler front-end:

1. **Block parser** scans lines and builds block nodes.
2. **Inline parser** tokenizes inline syntax for text, emphasis, links, and code spans.
3. **AST renderer** converts nodes into HTML with proper escaping.

```mermaid
flowchart LR
  A[Markdown Source] --> B[Block Parser]
  B --> C[Inline Parser]
  C --> D[AST]
  D --> E[HTML Renderer]
```

### Core Modules
- `src/parser/blockParser.js` handles headings, lists, blockquotes, and code fences.
- `src/parser/inlineParser.js` builds inline nodes with a single scan.
- `src/renderer/htmlRenderer.js` renders HTML with output escaping.
- `src/cli.js` provides a tiny, dependency-free CLI.

## Complexity Notes
- **Block parsing** runs in `O(n)` over lines.
- **Inline parsing** runs in `O(m)` over characters.
- **Space complexity** is `O(n)` for the AST.

## Usage

### Compile a file
```bash
node src/cli.js samples/sample.md -o samples/sample.html
```

### Emit the AST
```bash
node src/cli.js --ast samples/sample.md
```

### Pipe from stdin
```bash
cat samples/sample.md | node src/cli.js
```

## Tests
```bash
npm test
```

## Project Structure
```
src/
  cli.js
  index.js
  parser/
    blockParser.js
    inlineParser.js
    lineReader.js
  renderer/
    htmlRenderer.js
  utils/
    escape.js
docs/
  demo.svg
samples/
  sample.md
  sample.html
tests/
  parser.test.js
  renderer.test.js
```

## Limitations
- This parser aims for clarity and correctness over full Markdown spec coverage.
- GFM extensions (tables, task lists) are intentionally excluded.

## Author
Mo Shirmohammadi
- GitHub: [github.com/mohosy](https://github.com/mohosy)
