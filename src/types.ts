export enum TokenType {
  Heading = "Heading",
  Paragraph = "Paragraph",
  CodeBlock = "CodeBlock",
  Blockquote = "Blockquote",
  HorizontalRule = "HorizontalRule",
  UnorderedListItem = "UnorderedListItem",
  OrderedListItem = "OrderedListItem",
  BlankLine = "BlankLine",
}

export interface Token {
  type: TokenType;
  raw: string;
  content?: string;
  level?: number;
  language?: string;
  start?: number;
}

export type ASTNode =
  | { type: "Document"; children: ASTNode[] }
  | { type: "Heading"; level: number; children: ASTNode[] }
  | { type: "Paragraph"; children: ASTNode[] }
  | { type: "CodeBlock"; lang: string; code: string }
  | { type: "Blockquote"; children: ASTNode[] }
  | { type: "UnorderedList"; children: ASTNode[] }
  | { type: "OrderedList"; children: ASTNode[] }
  | { type: "ListItem"; children: ASTNode[] }
  | { type: "HRule" }
  | { type: "Text"; value: string }
  | { type: "Bold"; children: ASTNode[] }
  | { type: "Italic"; children: ASTNode[] }
  | { type: "BoldItalic"; children: ASTNode[] }
  | { type: "CodeSpan"; code: string }
  | { type: "Link"; href: string; title?: string; children: ASTNode[] }
  | { type: "Image"; src: string; alt: string }
  | { type: "Strikethrough"; children: ASTNode[] };
