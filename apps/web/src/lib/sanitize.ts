import { transform } from "ultrahtml";
import sanitize from "ultrahtml/transformers/sanitize";

const SANITIZE_OPTIONS = {
  allowElements: [
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "p",
    "br",
    "hr",
    "b",
    "i",
    "em",
    "strong",
    "strike",
    "u",
    "a",
    "ul",
    "ol",
    "li",
    "code",
    "pre",
    "blockquote",
    "img",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "div",
    "span",
  ],
  allowAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height"],
    code: ["class"],
    pre: ["class"],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
    div: ["class"],
    span: ["class"],
  },
} as const;

export async function sanitizeHtml(input: string): Promise<string> {
  return await transform(input, [sanitize(SANITIZE_OPTIONS)]);
}

export async function stripHtml(input: string): Promise<string> {
  return await transform(input, [sanitize({ allowElements: [] })]);
}
