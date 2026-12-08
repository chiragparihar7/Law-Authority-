import { describe, expect, it } from "vitest";
import {
  cleanArticleHtml,
  sanitizeArticleHtml,
} from "../modules/content/sanitizeArticleHtml.js";

describe("article HTML sanitizer", () => {
  describe("preserves supported editor formatting unchanged", () => {
    it.each([
      ["H2 heading", "<h2>Background</h2>"],
      ["H3 heading", "<h3>Facts</h3>"],
      ["bold, italic, underline", "<p><strong>b</strong> <em>i</em> <u>u</u> <s>s</s></p>"],
      ["superscript and subscript", "<p>AIR 1978 SC 597<sup>1</sup> H<sub>2</sub>O</p>"],
      ["centered paragraph", '<p style="text-align:center">Centered</p>'],
      ["justified heading", '<h2 style="text-align:justify">Heading</h2>'],
      ["unordered list", "<ul><li><p>One</p></li><li><p>Two</p></li></ul>"],
      ["ordered list", '<ol start="3"><li><p>Three</p></li></ol>'],
      ["blockquote", "<blockquote><p>Quoted text</p></blockquote>"],
      ["code block", "<pre><code>section 438</code></pre>"],
      [
        "image",
        '<img src="https://example.org/a.png" alt="Court building" class="article-image" />',
      ],
      [
        "table",
        '<table class="article-table"><tbody><tr><th colspan="1" rowspan="1"><p>Head</p></th></tr><tr><td colspan="2" rowspan="1" style="text-align:right"><p>Cell</p></td></tr></tbody></table>',
      ],
    ])("%s", (_label, html) => {
      expect(cleanArticleHtml(html)).toBe(html);
    });

    it("keeps links and forces a safe rel", () => {
      expect(
        cleanArticleHtml('<p><a href="https://indiacode.nic.in" target="_blank">India Code</a></p>'),
      ).toBe(
        '<p><a href="https://indiacode.nic.in" target="_blank" rel="noopener noreferrer nofollow">India Code</a></p>',
      );
    });

    it("is idempotent, so saving twice does not change the body", () => {
      const html =
        '<h2 style="text-align:center">Title</h2><p><a href="https://example.org" target="_blank">x</a></p><table class="article-table"><tbody><tr><td colspan="1" rowspan="1"><p>c</p></td></tr></tbody></table>';
      const once = cleanArticleHtml(html);
      expect(cleanArticleHtml(once)).toBe(once);
    });
  });

  describe("keeps the article title as the only H1", () => {
    it("converts h1 to h2 and h4-h6 to h3", () => {
      expect(cleanArticleHtml("<h1>A</h1><h4>B</h4><h5>C</h5><h6>D</h6>")).toBe(
        "<h2>A</h2><h3>B</h3><h3>C</h3><h3>D</h3>",
      );
    });
  });

  describe("removes unsafe or unsupported HTML", () => {
    it.each([
      ["script", "<p>ok</p><script>alert(1)</script>", "<p>ok</p>"],
      ["event handler", '<p onclick="alert(1)">ok</p>', "<p>ok</p>"],
      ["javascript link", '<p><a href="javascript:alert(1)">x</a></p>', '<p><a rel="noopener noreferrer nofollow">x</a></p>'],
      ["iframe", '<iframe src="https://example.org"></iframe><p>ok</p>', "<p>ok</p>"],
      ["style element", "<style>p{}</style><p>ok</p>", "<p>ok</p>"],
      ["non-alignment style", '<p style="color:red;text-align:left">ok</p>', '<p style="text-align:left">ok</p>'],
      ["invalid alignment", '<p style="text-align:url(x)">ok</p>', "<p>ok</p>"],
      ["data-URI image", '<img src="data:image/png;base64,AAAA" /><p>ok</p>', "<p>ok</p>"],
      ["javascript image", '<img src="javascript:alert(1)" /><p>ok</p>', "<p>ok</p>"],
      ["protocol-relative image", '<img src="//evil.example/x.png" /><p>ok</p>', "<p>ok</p>"],
      ["unknown class", '<img src="https://example.org/a.png" class="evil" />', '<img src="https://example.org/a.png" />'],
      ["non-_blank target", '<p><a href="https://example.org" target="_top">x</a></p>', '<p><a href="https://example.org" rel="noopener noreferrer nofollow">x</a></p>'],
      ["span colour marks", '<p><span style="color:red">red</span> <mark>hi</mark></p>', "<p>red hi</p>"],
    ])("%s", (_label, html, expected) => {
      expect(cleanArticleHtml(html)).toBe(expected);
    });
  });

  describe("validation", () => {
    it("rejects a body with no content after sanitization", () => {
      expect(() => sanitizeArticleHtml("<script>alert(1)</script>")).toThrow(
        /no content/i,
      );
      expect(() => sanitizeArticleHtml("<p>&nbsp;</p>")).toThrow(/no content/i);
    });

    it("accepts a body that is only an image", () => {
      const html = '<img src="https://example.org/a.png" alt="x" />';
      expect(sanitizeArticleHtml(html)).toBe(html);
    });
  });
});
