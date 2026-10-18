import { describe, expect, it } from "vitest";
import { decodeEntities, htmlToText } from "./html";

describe("htmlToText", () => {
  it("extracts title and main text, dropping scripts and nav", () => {
    const html = `<html><head><title>Tom &amp; Jerry</title><style>p{}</style></head>
      <body><nav>Menu</nav><main><h1>Hello</h1><p>World&nbsp;&#33;</p><script>steal()</script></main><footer>F</footer></body></html>`;
    const { title, text } = htmlToText(html);
    expect(title).toBe("Tom & Jerry");
    expect(text).toContain("Hello");
    expect(text).toContain("World !");
    expect(text).not.toMatch(/steal|Menu|p\{\}/);
  });
});

describe("htmlToText edge cases", () => {
  it("handles attributes containing > and drops tables/footnotes", () => {
    const html = `<body><p data-mw='{"a":"x>y"}'>Real text<sup class="reference">[1]</sup>.</p><table><tr><td>Infobox</td></tr></table></body>`;
    const { text } = htmlToText(html);
    expect(text).toBe("Real text.");
  });
});

describe("decodeEntities", () => {
  it("decodes numeric and named entities and ignores invalid ones", () => {
    expect(decodeEntities("&lt;b&gt; &#x41; &#66; &bogus; &#0;")).toBe("<b> A B &bogus; &#0;");
  });
});
