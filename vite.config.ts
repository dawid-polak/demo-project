// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// The real application is the framework-free static app at the repository root
// (index.html + css/ + js/ + assets/). This plugin mirrors those files into
// public/app before Vite starts, so the hosted preview can display the very same
// app inside an iframe. Opening index.html directly needs none of this.
function mirrorStandaloneApp() {
  const root = process.cwd();
  const target = path.join(root, "public", "app");
  const sources = ["index.html", "css", "js", "assets"];
  // Overwrite in place (no rm) so the mirrored app is never momentarily missing
  // its CSS/JS while the preview iframe is loading it.
  const copy = () => {
    fs.mkdirSync(target, { recursive: true });
    for (const entry of sources) {
      const src = path.join(root, entry);
      if (!fs.existsSync(src)) continue;
      fs.cpSync(src, path.join(target, entry), { recursive: true, force: true });

      // The hosting build treats the repository-level index.html as the root
      // document. Its relative URLs therefore resolve to /css, /js and /assets.
      // Publish those directories at the root as well as under /app so both the
      // hosted root page and the preview iframe receive real static files rather
      // than the HTML fallback response.
      if (entry !== "index.html") {
        fs.cpSync(src, path.join(root, "public", entry), { recursive: true, force: true });
      }
    }
  };
  const isRelevant = (file: string) => {
    const rel = path.relative(root, file);
    if (rel.startsWith("..") || rel.startsWith("public")) return false;
    const top = rel.split(path.sep)[0];
    return sources.includes(top ?? "");
  };
  copy();
  return {
    name: "mirror-standalone-app",
    buildStart: copy,
    configureServer(server: {
      watcher: { add: (p: string[]) => void; on: (e: string, cb: (f: string) => void) => void };
    }) {
      server.watcher.add([
        path.join(root, "index.html"),
        path.join(root, "css"),
        path.join(root, "js"),
        path.join(root, "assets"),
      ]);
      const onChange = (file: string) => {
        if (isRelevant(file)) copy();
      };
      server.watcher.on("change", onChange);
      server.watcher.on("add", onChange);
    },
  };
}

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    plugins: [mirrorStandaloneApp()],
  },
});
