export { lex } from "./lexer";
export { parse, parseInline } from "./parser";
export { generate } from "./codegen";
export { TokenType, ASTNode } from "./types";

import { lex } from "./lexer";
import { parse } from "./parser";
import { generate } from "./codegen";

export function compile(markdown: string): string {
  return generate(parse(lex(markdown)));
}
