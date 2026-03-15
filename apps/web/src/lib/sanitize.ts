import { transform, type Transformer, type ElementNode } from "ultrahtml";
import sanitize from "ultrahtml/transformers/sanitize";

const ALLOWED_HREF_PROTOCOLS = /^(https?:|mailto:|tel:|#|\/)/i;

/**
 * Post-sanitize transformer that strips dangerous href protocols
 * (e.g. javascript:, data:, vbscript:) from anchor tags.
 */
function filterDangerousHrefProtocols(): Transformer {
  return (node) => {
    if (node.type === 1 && (node as ElementNode).name === "a") {
      const attrs = (node as ElementNode).attributes;
      const href = attrs.href;
      if (typeof href === "string" && !ALLOWED_HREF_PROTOCOLS.test(href)) {
        delete attrs.href;
      }
    }
    return node;
  };
}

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
};

export async function sanitizeHtml(input: string): Promise<string> {
  return await transform(input, [
    sanitize(SANITIZE_OPTIONS),
    filterDangerousHrefProtocols(),
  ]);
}

export async function stripHtml(input: string): Promise<string> {
  return await transform(input, [sanitize({ allowElements: [] })]);
}
