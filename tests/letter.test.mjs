import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

// The template imports without file endings, which only the site's build understands, so this runs its text on its own.
const { stripTypeScriptTypes } = await import("node:module");
const source = readFileSync(new URL("../lib/email-template.ts", import.meta.url), "utf8").replace(/^import .*$/m, "");
const { renderLetter } = await import(`data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`);

test("a letter keeps its lines, links web addresses, and can't add HTML", () => {
  const { html, text } = renderLetter("Hi <b>Pat</b>,\n\nPhone: 1\nWebsite: https://example.com/a?b=1&c=2.\n\nBye");
  assert.equal(text, "Hi <b>Pat</b>,\n\nPhone: 1\nWebsite: https://example.com/a?b=1&c=2.\n\nBye");
  assert.ok(html.includes("Hi &lt;b&gt;Pat&lt;/b&gt;,</p>"));
  assert.ok(html.includes('Phone: 1<br>Website: <a href="https://example.com/a?b=1&amp;c=2"'));
  assert.equal(html.match(/<p /g).length, 3);
  assert.ok(!renderLetter('https://x.com/"onclick="y').html.includes('"onclick'));
});
