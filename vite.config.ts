import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "prototype-dev-entry",
      configureServer(server) {
        server.middlewares.use((request, _response, next) => {
          const [path, query] = (request.url ?? "").split("?", 2);
          if (path === "/" || path === "/index.html" || ["/basic.html", "/everyday.html", "/plus.html"].includes(path)) {
            request.url = query ? `/app.html?${query}` : "/app.html";
          }
          next();
        });
      },
    },
  ],
  base: "./",
  build: {
    rollupOptions: {
      input: resolve(process.cwd(), "app.html"),
    },
  },
});
