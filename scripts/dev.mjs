import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const nodeVersion = process.versions.node.split(".").map(Number);
const supportsWebStorageFlag =
  nodeVersion[0] > 22 || (nodeVersion[0] === 22 && nodeVersion[1] >= 4);
const env = { ...process.env };

if (supportsWebStorageFlag && !env.NODE_OPTIONS?.includes("--no-webstorage")) {
  env.NODE_OPTIONS = [env.NODE_OPTIONS, "--no-webstorage"].filter(Boolean).join(" ");
}

const concurrentlyPath = fileURLToPath(
  new URL("../node_modules/concurrently/dist/bin/concurrently.js", import.meta.url)
);
const services = [
  "--kill-others-on-fail",
  "--names",
  "API,STOREFRONT,ADMIN",
  "pnpm --dir backend dev",
  "pnpm --dir client exec next dev --turbopack --port 3000",
  "pnpm --dir admin exec next dev --turbopack --port 3001",
];
const child = spawn(process.execPath, [concurrentlyPath, ...services], {
  env,
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("error", (error) => {
  console.error("Could not start the development services.", error);
  process.exitCode = 1;
});

child.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
