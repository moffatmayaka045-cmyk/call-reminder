import {readFileSync} from "node:fs";
import {defineConfig} from "vite";

export default defineConfig({
  plugins: [{
    name: "copy-firebase-messaging-worker",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "firebase-messaging-sw.js",
        source: readFileSync(new URL("./firebase-messaging-sw.js", import.meta.url), "utf8"),
      });
    },
  }],
});
