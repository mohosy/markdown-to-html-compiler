#!/usr/bin/env node
import fs from "node:fs";
import process from "node:process";
import { parseMarkdown } from "./parser/blockParser.js";
import { renderHtml } from "./renderer/htmlRenderer.js";

function printHelp() {
  const help = `Markdown-to-HTML Compiler

Usage:
  mdc <input.md> [-o output.html]
  mdc --ast <input.md>
  cat input.md | mdc -o output.html

Options:
  -o, --output   Write output to a file
  --ast          Emit the AST as JSON instead of HTML
  -h, --help     Show this help message
`;
  process.stdout.write(help);
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => {
      data += chunk;
    });
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", reject);
  });
}

async function main() {
  const args = process.argv.slice(2);
  let inputPath = null;
  let outputPath = null;
  let emitAst = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "-h" || arg === "--help") {
      printHelp();
      return;
    }
    if (arg === "-o" || arg === "--output") {
      outputPath = args[i + 1];
      i += 1;
      continue;
    }
    if (arg === "--ast") {
      emitAst = true;
      continue;
    }
    if (!inputPath && !arg.startsWith("-")) {
      inputPath = arg;
      continue;
    }
  }

  let markdown = "";
  if (inputPath) {
    markdown = fs.readFileSync(inputPath, "utf8");
  } else if (!process.stdin.isTTY) {
    markdown = await readStdin();
  } else {
    printHelp();
    process.exit(1);
  }

  const ast = parseMarkdown(markdown);
  const output = emitAst ? JSON.stringify(ast, null, 2) : renderHtml(ast);

  if (outputPath) {
    fs.writeFileSync(outputPath, output, "utf8");
  } else {
    process.stdout.write(output);
  }
}

main().catch((error) => {
  process.stderr.write(`Error: ${error.message}\n`);
  process.exit(1);
});
