import type { Site } from "./site";

export type Block =
  | { text: string }
  | { heading: string }
  | { code: string }
  | { rows: [label: string, value: string, href?: string][] }
  | { button: string; href: string }
  | { note: string };

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FONT = "font-family:Inter,'Helvetica Neue',Helvetica,Arial,sans-serif;";

function blockHtml(block: Block): string {
  if ("text" in block) return `<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#000000;">${escape(block.text)}</p>`;
  if ("heading" in block) {
    return `<h2 style="margin:36px 0 12px;padding-top:24px;border-top:1px solid #000000;font-size:20px;line-height:1.2;font-weight:600;letter-spacing:-0.02em;color:#000000;">${escape(block.heading)}</h2>`;
  }
  if ("code" in block) {
    return `<p style="margin:0 0 24px;padding:22px 12px;border:1px solid #000000;text-align:center;font-size:36px;line-height:1;font-weight:600;letter-spacing:0.18em;color:#000000;">${escape(block.code)}</p>`;
  }
  if ("rows" in block) {
    const cell = "padding:12px 0;border-top:1px solid #E5E5E5;font-size:15px;line-height:1.45;vertical-align:top;";
    const rows = block.rows.map(([label, value, href]) => {
      const shown = href ? `<a href="${escape(href)}" style="color:#000000;text-decoration:underline;">${escape(value)}</a>` : escape(value);
      return `<tr><th scope="row" align="left" width="38%" style="${cell}padding-right:16px;font-weight:400;color:#666666;">${escape(label)}</th><td style="${cell}font-weight:500;color:#000000;word-break:break-word;">${shown}</td></tr>`;
    });
    return `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;border-bottom:1px solid #E5E5E5;border-collapse:collapse;">${rows.join("")}</table>`;
  }
  if ("button" in block) {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;"><tr><td bgcolor="#000000"><a href="${escape(block.href)}" style="display:inline-block;padding:16px 26px;border:1px solid #000000;font-size:13px;line-height:1;font-weight:500;letter-spacing:0.04em;text-transform:uppercase;text-decoration:none;color:#FFFFFF;">${escape(block.button)}</a></td></tr></table>`;
  }
  return `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#666666;">${escape(block.note)}</p>`;
}

function blockText(block: Block): string {
  if ("text" in block) return block.text;
  if ("heading" in block) return block.heading.toUpperCase();
  if ("code" in block) return block.code;
  if ("rows" in block) return block.rows.map(([label, value]) => `${label}: ${value}`).join("\n");
  if ("button" in block) return `${block.button}: ${block.href}`;
  return block.note;
}

/**
 * Builds the HTML and plain-text versions of an email from the same content.
 * Uses tables and inline styles because many email apps ignore anything newer.
 * `preview` is the line inboxes show after the subject.
 */
export function renderEmail(site: Pick<Site, "name" | "url">, { title, preview, blocks }: { title: string; preview: string; blocks: Block[] }) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>${escape(title)}</title>
</head>
<body style="margin:0;padding:0;background:#F5F5F5;${FONT}">
<div style="display:none;max-height:0;overflow:hidden;">${escape(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F5F5F5"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;text-align:left;">
<tr><td bgcolor="#080808" style="padding:20px 28px;${FONT}"><a href="${escape(site.url)}" style="font-size:18px;line-height:1.2;font-weight:600;letter-spacing:-0.02em;text-decoration:none;color:#FFFFFF;">${escape(site.name)}</a></td></tr>
<tr><td bgcolor="#FFFFFF" style="padding:40px 28px 24px;${FONT}">
<h1 style="margin:0 0 24px;font-size:34px;line-height:1.02;font-weight:600;letter-spacing:-0.04em;text-transform:uppercase;color:#000000;">${escape(title)}</h1>
${blocks.map(blockHtml).join("\n")}
</td></tr>
<tr><td style="padding:20px 28px;${FONT}font-size:13px;line-height:1.6;color:#666666;">${escape(site.name)}<br><a href="${escape(site.url)}/privacy" style="color:#666666;text-decoration:underline;">Privacy Policy</a></td></tr>
</table>
</td></tr></table>
</body>
</html>`;
  return { html, text: [title, ...blocks.map(blockText), `${site.name}\n${site.url}`].join("\n\n") };
}

/** A letter from one person to another: only their words, with web addresses made into links. */
export function renderLetter(body: string) {
  const linked = (text: string) => escape(text).replace(/https:\/\/[^\s<]*[^\s<.,)]/g, (url) => `<a href="${url}" style="color:#000000;text-decoration:underline;">${url}</a>`);
  const paragraphs = body.split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px;">${linked(p).replace(/\n/g, "<br>")}</p>`);
  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:16px;${FONT}font-size:16px;line-height:1.5;color:#000000;">
<div style="max-width:560px;">
${paragraphs.join("\n")}
</div>
</body>
</html>`;
  return { html, text: body };
}
