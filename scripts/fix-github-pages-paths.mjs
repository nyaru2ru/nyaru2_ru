import fs from "node:fs";
import path from "node:path";

const dist = path.resolve("dist");
const base = "/nyaru2_ru";

if (!fs.existsSync(path.join(dist, "index.html"))) {
  throw new Error("dist/index.html not found");
}

const roots = new Set(fs.readdirSync(dist));

function fix(url) {
  if (!url.startsWith("/") || url.startsWith("//")) {
    return url;
  }

  if (url === base || url.startsWith(base + "/")) {
    return url;
  }

  const name = url.slice(1).split(/[/?#]/)[0];

  if (name === "" ||
      roots.has(name) ||
      roots.has(name + ".html")) {
    return base + url;
  }

  return url;
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, {
    withFileTypes: true
  })) {
    const file = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      walk(file);
      continue;
    }

    if (!/\.(html|css|js|json)$/.test(file)) {
      continue;
    }

    const before = fs.readFileSync(file, "utf8");
    let after = before;

    if (file.endsWith(".html")) {
      after = after.replace(
        /(\b(?:href|src|poster|action|data-src)\s*=\s*)(["'])(\/[^"']*)\2/gi,
        (m, attr, quote, url) =>
          attr + quote + fix(url) + quote
      );

      after = after.replace(
        /(\bsrcset\s*=\s*)(["'])([^"']*)\2/gi,
        (m, attr, quote, value) =>
          attr + quote + value.replace(
            /(^|,\s*)(\/[^\s,]+)/g,
            (m, start, url) => start + fix(url)
          ) + quote
      );
    }

    after = after.replace(
      /url\(\s*(["']?)(\/[^)"'\s]+)\1\s*\)/gi,
      (m, quote, url) =>
        "url(" + quote + fix(url) + quote + ")"
    );

    after = after.replace(
      /(["'`])(\/[A-Za-z0-9_.-]+)(?=[/?#"'`])/g,
      (m, quote, url) => quote + fix(url)
    );

    if (before !== after) {
      fs.writeFileSync(file, after, "utf8");
      console.log("Fixed:", file);
    }
  }
}

walk(dist);
console.log("GitHub Pages paths fixed.");