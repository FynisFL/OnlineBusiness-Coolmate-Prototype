import { copyFile, rm } from "node:fs/promises";

await copyFile("dist/app.html", "dist/index.html");
await rm("dist/app.html");
