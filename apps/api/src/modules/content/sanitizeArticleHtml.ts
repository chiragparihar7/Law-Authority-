import sanitizeHtml from "sanitize-html";
import { HttpError } from "../../utils/httpError.js";

/**
 * Allow-list sanitizer for article bodies produced by the admin rich-text
 * editor (apps/web/src/components/admin/ArticleRichTextEditor.tsx).
 *
 * Supported formatting: H2/H3 headings (the article title is the page H1),
 * bold/italic/underline/strikethrough, superscript/subscript, text alignment,
 * ordered/unordered lists, links, blockquotes, code blocks, images and tables.
 * Anything else is removed; unrestricted HTML is never stored.
 */
const TEXT_ALIGN = [/^(left|center|right|justify)$/];

const ALIGNABLE = ["p", "h2", "h3", "th", "td"];

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "h2",
    "h3",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "sup",
    "sub",
    "ul",
    "ol",
    "li",
    "blockquote",
    "a",
    "br",
    "hr",
    "pre",
    "code",
    "img",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
  ],
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "class"],
    table: ["class"],
    th: ["colspan", "rowspan", "style"],
    td: ["colspan", "rowspan", "style"],
    ol: ["start"],
    p: ["style"],
    h2: ["style"],
    h3: ["style"],
  },
  allowedClasses: {
    img: ["article-image"],
    table: ["article-table"],
  },
  allowedStyles: Object.fromEntries(
    ALIGNABLE.map((tag) => [tag, { "text-align": TEXT_ALIGN }]),
  ),
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowProtocolRelative: false,
  transformTags: {
    // The article title is the page's only H1; other levels map to H2/H3.
    h1: "h2",
    h4: "h3",
    h5: "h3",
    h6: "h3",
    a: (tagName, attribs) => {
      const attributes: sanitizeHtml.Attributes = {
        ...attribs,
        rel: "noopener noreferrer nofollow",
      };
      if (attribs.target === "_blank") attributes.target = "_blank";
      else delete attributes.target;
      return { tagName, attribs: attributes };
    },
  },
  exclusiveFilter: (frame) => frame.tag === "img" && !frame.attribs.src,
  disallowedTagsMode: "discard",
};

/** Sanitize without validation. Exported for tests. */
export function cleanArticleHtml(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS).trim();
}

/**
 * Sanitize an article body and reject it when nothing meaningful is left
 * (for example, a body made only of disallowed markup).
 */
export function sanitizeArticleHtml(html: string): string {
  const clean = cleanArticleHtml(html);
  const text = sanitizeHtml(clean, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .trim();

  if (!text && !/<img\s/i.test(clean)) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      "Article body has no content after removing unsupported HTML.",
    );
  }

  return clean;
}
