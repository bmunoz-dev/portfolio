// Builds the one-page CV PDFs served at /cv/BM_CV_{ES,EN}.pdf from cv/{es,en}.json.
// Usage: pnpm cv   (writes public/cv/BM_CV_*.pdf; pass --html to also keep the HTML next to them)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const keepHtml = process.argv.includes("--html");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const link = (l) => (l.href ? `<a href="${esc(l.href)}">${esc(l.label)}</a>` : `<span>${esc(l.label)}</span>`);
const list = (items) => (items?.length ? `<ul>${items.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : "");
const stack = (s) => (s ? `<p class="stack">${esc(s)}</p>` : "");
const section = (label, body) => `<section><h2>${esc(label)}</h2><div class="body">${body}</div></section>`;

function render(cv) {
  const experience = cv.experience
    .map(
      (e) => `<article>
        <header><h3>${esc(e.role)} <span class="at">· ${esc(e.org)}</span></h3><p class="period">${esc(e.period)}</p></header>
        ${e.meta ? `<p class="meta">${esc(e.meta)}</p>` : ""}${list(e.bullets)}${stack(e.stack)}</article>`,
    )
    .join("");
  const projects = cv.projects
    .map(
      (p) => `<article>
        <header><h3>${esc(p.name)}</h3>${p.link ? `<p class="period">${link(p.link)}</p>` : ""}</header>
        <p class="summary">${esc(p.summary)}</p>${list(p.bullets)}${stack(p.stack)}</article>`,
    )
    .join("");
  const skills = `<dl class="skills">${cv.skills.map((s) => `<dt>${esc(s.group)}</dt><dd>${esc(s.items)}</dd>`).join("")}</dl>`;
  const education = cv.education
    .map(
      (e) => `<article class="edu">
        <header><h3>${esc(e.title)}${e.org ? ` <span class="at">· ${esc(e.org)}</span>` : ""}</h3>${e.period ? `<p class="period">${esc(e.period)}</p>` : ""}</header>
        ${e.note ? `<p class="meta">${esc(e.note)}</p>` : ""}</article>`,
    )
    .join("");
  const languages = `<p class="langs">${cv.languages.map((l) => `<span><b>${esc(l.name)}</b> ${esc(l.level)}</span>`).join("")}</p>`;

  return `<!doctype html>
<html lang="${cv.lang}"><head><meta charset="utf-8"><title>${esc(cv.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=block" rel="stylesheet">
<style>${readFileSync(join(root, "cv/cv.css"), "utf8")}</style></head>
<body>
<header class="top">
  <div>
    <h1>${esc(cv.name)}</h1>
    <p class="role">${esc(cv.role)}</p>
  </div>
  <ul class="contact">${cv.contact.map((c) => `<li>${link(c)}</li>`).join("")}</ul>
</header>
${section(cv.labels.profile, `<p class="profile">${esc(cv.profile)}</p>`)}
${section(cv.labels.experience, experience)}
${section(cv.labels.skills, skills)}
${section(cv.labels.projects, projects)}
${section(cv.labels.education, education)}
${section(cv.labels.languages, languages)}
</body></html>`;
}

const browser = await chromium.launch();
for (const lang of ["es", "en"]) {
  const cv = JSON.parse(readFileSync(join(root, `cv/${lang}.json`), "utf8"));
  const html = render(cv);
  if (keepHtml) writeFileSync(join(root, `public/cv/BM_CV_${lang.toUpperCase()}.html`), html);
  // Lay out at the A4 content width (210 mm minus the 14 mm side margins), so the height check below matches the PDF.
  const page = await browser.newPage({ viewport: { width: Math.round(((210 - 2 * 14) * 96) / 25.4), height: 1123 } });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const pages = await page.evaluate(() => Math.ceil(document.body.scrollHeight / ((297 - 2 * 9) * 96 / 25.4)));
  await page.pdf({ path: join(root, `public/cv/BM_CV_${lang.toUpperCase()}.pdf`), format: "A4", printBackground: true, preferCSSPageSize: true });
  console.log(`public/cv/BM_CV_${lang.toUpperCase()}.pdf${pages > 1 ? `  (warning: content runs to ~${pages} pages)` : ""}`);
  await page.close();
}
await browser.close();
