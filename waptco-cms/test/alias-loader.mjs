import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";

const srcDir = path.resolve(process.cwd(), "src");

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const subpath = specifier.slice(2);
    const basePath = path.join(srcDir, subpath);
    const candidates = [
      basePath,
      basePath + ".js",
      basePath + ".jsx",
      basePath + ".mjs",
      basePath + ".json",
      path.join(basePath, "index.js"),
      path.join(basePath, "index.jsx"),
    ];

    for (const cand of candidates) {
      if (fs.existsSync(cand) && !fs.statSync(cand).isDirectory()) {
        return nextResolve(pathToFileURL(cand).href, context);
      }
    }
  }
  return nextResolve(specifier, context);
}
