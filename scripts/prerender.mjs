// Writes the page's words into the built HTML, so search engines and slow phones
// get them without waiting for JavaScript. The browser then renders over them.
import { readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

const out = new URL("../dist/public/", import.meta.url);
const page = readFileSync(new URL("index.html", out), "utf8");
const placeholder = /<!--app-->[\s\S]*<!--\/app-->/;
if (!placeholder.test(page)) throw new Error("index.html lost its app markers");

const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});
const render = async file =>
  renderToString(createElement((await vite.ssrLoadModule(file)).default));
const home = await render("/src/designs/ShopDesign.tsx");
const lost = await render("/src/pages/NotFound.tsx");
await vite.close();

writeFileSync(
  new URL("index.html", out),
  page.replace(placeholder, () => home)
);
// Vercel serves this file, with status 404, for any address that does not exist
writeFileSync(
  new URL("404.html", out),
  page
    .replace(placeholder, () => lost)
    .replace(
      /<title>.*<\/title>/,
      "<title>Page not found | Muslim Traders</title>"
    )
    .replace(
      /<link rel="canonical"[^>]*>/,
      '<meta name="robots" content="noindex" />'
    )
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "")
);
