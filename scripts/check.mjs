// Runs lint, types and unit tests at the same time. Every check always runs to
// the end; output is shown for the ones that failed.
import { spawn } from "node:child_process";

const CHECKS = ["lint", "typecheck", "test"];

function run(name) {
  const startedAt = Date.now();
  return new Promise((resolve) => {
    const child = spawn("npm", ["run", "--silent", name], {
      shell: process.platform === "win32",
    });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("error", (error) => (output += error.message));
    child.on("close", (code) => {
      const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
      console.log(`${code === 0 ? "✔" : "✘"} ${name} (${seconds}s)`);
      resolve({ name, passed: code === 0, output });
    });
  });
}

const failed = (await Promise.all(CHECKS.map(run))).filter(
  ({ passed }) => !passed,
);
for (const { name, output } of failed) {
  console.log(`\n--- ${name} ---\n${output.trim()}`);
}
process.exitCode = failed.length > 0 ? 1 : 0;
