import { readFile, writeFile, rm } from "node:fs/promises";

const base = "https://fynisfl.github.io/OnlineBusiness-Coolmate-Prototype/dist/";
const pages = JSON.parse(await readFile("src/pages.json", "utf8"));
const shell = await readFile("dist/app.html", "utf8");
const paths = Object.keys(pages);
const file = key => key === "home" ? "" : key + ".html";
const links = paths.map(key => `<p><a href="./${file(key)}">${key === "home" ? "Các gói Essentials" : pages[key].h}</a></p>`).join("");
for (const key of paths) {
  const {title, h, description} = pages[key];
  const html = shell.replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description".*?>/, `<meta name="description" content="${description}">`)
    .replace(base, base + file(key))
    .replace('<div id="root"></div>', `<div id="root"><main class="section-wrap">
      <p>Coolmate Essentials 3.0 · Prototype sinh viên</p>
      <h1>${h}</h1><p>${description}</p>
      <p>Giá đề xuất, tham chiếu ngày 01/12/2026. Không đặt hàng, thu tiền hay giao hàng thật.</p>
      <nav aria-label="Các gói">${links}</nav></main></div>`);
  await writeFile("dist/" + (file(key) || "index.html"), html);
}
await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(k => `  <url><loc>${base + file(k)}</loc></url>`).join("\n")}
</urlset>\n`);
await rm("dist/app.html");
