import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const mode = process.argv[2] ?? "dev";
const port = process.env.PORT || "6022";
const next_bin = require.resolve("next/dist/bin/next");

const child = spawn(process.execPath, [next_bin, mode, "-H", "0.0.0.0", "-p", port], { stdio: "inherit", env: process.env });
child.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
