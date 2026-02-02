#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import { compile } from "./index";
import { lex } from "./lexer";
import { parse } from "./parser";

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  console.log(`
markdown-to-html-compiler (mdc)

Usage:
  mdc <file.md>              Compile Markdown to HTML (stdout)
  mdc <file.md> -o out.html  Write HTML to file
  mdc <file.md> --ast        Print the AST as JSON
  mdc <file.md> --tokens     Print the token stream
  mdc --help                 Show this help

Options:
  -o, --output <file>   Write output to file instead of stdout
  --ast                 Output the AST as JSON
  --tokens              Output the lexer token stream as JSON
  --wrap                Wrap output in a full HTML document
  `);
  process.exit(0);
}

const inputFile = args.find((a) => !a.startsWith("-") && !args[args.indexOf(a) - 1]?.match(/^-o$|^--output$/));
if (!inputFile) { console.error("Error: no input file specified"); process.exit(1); }

const filePath = path.resolve(inputFile);
if (!fs.existsSync(filePath)) { console.error(`Error: file not found: ${filePath}`); process.exit(1); }

const markdown = fs.readFileSync(filePath, "utf-8");

if (args.includes("--tokens")) {
  console.log(JSON.stringify(lex(markdown), null, 2));
  process.exit(0);
}

if (args.includes("--ast")) {
  console.log(JSON.stringify(parse(lex(markdown)), null, 2));
  process.exit(0);
}

let html = compile(markdown);

if (args.includes("--wrap")) {
  html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${path.basename(filePath, path.extname(filePath))}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; max-width: 800px; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; color: #24292e; }
  pre { background: #f6f8fa; padding: 16px; border-radius: 6px; overflow-x: auto; }
  code { background: #f6f8fa; padding: 0.2em 0.4em; border-radius: 3px; font-size: 85%; }
  pre code { background: none; padding: 0; }
  blockquote { border-left: 4px solid #dfe2e5; margin: 0; padding: 0 1em; color: #6a737d; }
  img { max-width: 100%; }
  hr { border: none; border-top: 1px solid #e1e4e8; margin: 24px 0; }
  table { border-collapse: collapse; } th, td { border: 1px solid #dfe2e5; padding: 6px 13px; }
</style>
</head>
<body>
${html}
</body>
</html>`;
}

const outputIdx = args.indexOf("-o") !== -1 ? args.indexOf("-o") : args.indexOf("--output");
if (outputIdx !== -1 && args[outputIdx + 1]) {
  fs.writeFileSync(args[outputIdx + 1], html, "utf-8");
  console.log(`Written to ${args[outputIdx + 1]}`);
} else {
  process.stdout.write(html);
}
