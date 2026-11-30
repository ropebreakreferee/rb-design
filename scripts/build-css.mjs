// Compile scss/rb-bootstrap.scss → dist/rb-bootstrap.css (+ .min.css, maps)
import * as sass from "sass";
import { cpSync, mkdirSync, writeFileSync, watch } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const entry = resolve(root, "scss/rb-bootstrap.scss");
const outDir = resolve(root, "dist");

const silence = ["import", "global-builtin", "color-functions", "if-function"];

function build() {
  mkdirSync(outDir, { recursive: true });
  for (const [name, style] of [
    ["rb-bootstrap.css", "expanded"],
    ["rb-bootstrap.min.css", "compressed"],
  ]) {
    const result = sass.compile(entry, {
      style,
      sourceMap: true,
      sourceMapIncludeSources: false,
      quietDeps: true,
      silenceDeprecations: silence,
      loadPaths: [resolve(root, "node_modules")],
    });
    const map = result.sourceMap;
    map.sources = map.sources.map((s) => s.replace(`file://${root}/`, "../"));
    writeFileSync(resolve(outDir, name), `${result.css}\n/*# sourceMappingURL=${name}.map */\n`);
    writeFileSync(resolve(outDir, `${name}.map`), JSON.stringify(map));
    const kb = (Buffer.byteLength(result.css) / 1024).toFixed(1);
    console.log(`dist/${name}  ${kb} kB`);
  }
  cpSync(resolve(root, "fonts"), resolve(outDir, "fonts"), { recursive: true });
}

build();

if (process.argv.includes("--watch")) {
  console.log("watching scss/ …");
  watch(resolve(root, "scss"), { recursive: true }, () => {
    try {
      build();
    } catch (err) {
      console.error(err.message);
    }
  });
}
