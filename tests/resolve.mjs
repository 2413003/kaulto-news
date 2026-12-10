import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src");

/** Resolve "@/x" to src/x and add the ".ts" (or "/index.ts") that the sources leave off their imports. */
export async function resolve(specifier, context, next) {
  let target = specifier;
  if (target.startsWith("@/")) target = pathToFileURL(path.join(src, target.slice(2))).href;
  if ((target.startsWith(".") || target.startsWith("file:")) && !path.extname(target) && context.parentURL) {
    const found = [`${target}.ts`, `${target}/index.ts`]
      .map((candidate) => new URL(candidate, context.parentURL))
      .find((candidate) => existsSync(candidate));
    if (found) target = found.href;
  }
  return next(target, context);
}
