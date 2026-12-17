// Serves the production build (dist/spa) for the end-to-end tests. Usage: node e2e/serve-dist.mjs <port>
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve("dist/spa");
const port = Number(process.argv[2] ?? 9111);
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".geojson": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff"
};

createServer((req, res) => {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");
  const file = join(root, normalize(decodeURIComponent(pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    const index = join(root, "index.html");
    if (pathname === "/" && existsSync(index)) {
      res.writeHead(200, { "Content-Type": "text/html" });
      createReadStream(index).pipe(res);
      return;
    }
    res.writeHead(404).end("Not found");
    return;
  }
  res.writeHead(200, {
    "Content-Type": types[extname(file)] ?? "application/octet-stream"
  });
  createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => {
  console.log(`Serving ${root} on http://127.0.0.1:${port}`);
});
