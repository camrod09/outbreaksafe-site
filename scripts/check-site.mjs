import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pages = ["index", "about", "platform", "services", "contact", "privacy-policy"];
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

for (const page of pages) {
  const html = read(`legacy-pages/${page}.html`);
  if (!html.includes("<html") || !html.includes("<body")) {
    throw new Error(`Invalid or missing HTML page: ${page}`);
  }
  if (/cms-content\.js|\bdata-cms-id\s*=|data-tina-field|tina-preview/i.test(html)) {
    throw new Error(`Obsolete CMS integration found in ${page}.html`);
  }
  for (const [, raw] of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)) {
    if (/^(?:https?:|\/\/|data:)/i.test(raw)) continue;
    const file = raw.split(/[?#]/)[0].replace(/^\//, "");
    if (!fs.existsSync(path.join(root, "public", file))) {
      throw new Error(`Missing local script used in ${page}.html: ${file}`);
    }
  }
}

const pkg = JSON.parse(read("package.json"));
if (pkg.dependencies?.tinacms || pkg.devDependencies?.["@tinacms/cli"]) {
  throw new Error("CMS dependency still configured");
}
if (fs.existsSync(path.join(root, "public", "cms-content.js"))) {
  throw new Error("CMS content override script still published");
}
console.log("Checked six public pages: HTML authoritative, no CMS override, local scripts present.");
