// Lets `node --test` run the TypeScript sources as they are written: Node strips
// the types itself; this adds the two things a bundler does for imports.
import { register } from "node:module";

register("./resolve.mjs", import.meta.url);
