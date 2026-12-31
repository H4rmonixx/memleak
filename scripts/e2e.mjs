// Runs the browser tests on a production build with a new, empty database in a
// Docker container. DATABASE_URL from .env is replaced, never used.
// Arguments go to Playwright, e.g. npm run test:e2e -- editor --headed
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const container = `memleak-e2e-${randomBytes(4).toString("hex")}`;
const running = new Set();
let stopping = false;

/** Resolves with the output; `live` prints it instead. */
function run(command, args, { env = process.env, live = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      env,
      stdio: live ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    running.add(child);
    let output = "";
    child.stdout?.on("data", (chunk) => (output += chunk));
    child.stderr?.on("data", (chunk) => (output += chunk));
    child.on("error", reject);
    child.on("close", (code) => {
      running.delete(child);
      if (code === 0) {
        resolve(output);
      } else {
        reject(new Error(`${command} ${args.join(" ")} failed\n${output}`));
      }
    });
  });
}

/** Runs the command of an installed package. */
function runBin(name, args, options) {
  return run(path.join("node_modules", ".bin", name), args, options);
}

async function step(name, work) {
  const startedAt = Date.now();
  const result = await work();
  console.log(`✔ ${name} (${((Date.now() - startedAt) / 1000).toFixed(1)}s)`);
  return result;
}

async function waitUntil(isReady, what) {
  for (let attempt = 0; attempt < 150; attempt += 1) {
    if (stopping) {
      throw new Error("Stopped.");
    }
    if (await isReady().catch(() => false)) {
      return;
    }
    await sleep(200);
  }
  throw new Error(`${what} did not start in 30 seconds.`);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function startDatabase() {
  await run("docker", [
    "run", "--detach", "--rm", "--name", container,
    "--env", "POSTGRES_PASSWORD=e2e",
    "--publish", "127.0.0.1::5432",
    "postgres:18",
  ]);
  const address = (await run("docker", ["port", container, "5432"])).trim();
  // Over TCP: the image first starts a server that listens only locally.
  await waitUntil(
    () =>
      run("docker", ["exec", container, "pg_isready", "-h", "127.0.0.1"]).then(
        () => true,
      ),
    "The database",
  );
  return `postgresql://postgres:e2e@${address}/postgres`;
}

async function main() {
  const uploads = await mkdtemp(path.join(tmpdir(), "memleak-e2e-"));

  try {
    const databaseUrl = await step("database", startDatabase);
    const env = {
      ...process.env,
      DATABASE_URL: databaseUrl,
      UPLOADS_DIR: uploads,
    };
    await Promise.all([
      step("migrations", () =>
        runBin("prisma", ["db", "migrate", "--no-advance-ref"], { env }),
      ),
      step("build", () => runBin("next", ["build"], { env })),
    ]);

    const port = await freePort();
    const baseUrl = `http://localhost:${port}`;
    const server = runBin("next", ["start", "--port", String(port)], { env });
    let serverError = null;
    server.catch((error) => (serverError = error));
    await step("server", () =>
      waitUntil(async () => {
        if (serverError) {
          throw serverError;
        }
        return (await fetch(`${baseUrl}/login`)).ok;
      }, "The app"),
    );

    await runBin("playwright", ["test", ...process.argv.slice(2)], {
      live: true,
      env: { ...env, E2E_BASE_URL: baseUrl },
    });
  } finally {
    stopping = true;
    for (const child of running) {
      child.kill();
    }
    await run("docker", ["stop", "--time", "1", container]).catch(() => {});
    await rm(uploads, { recursive: true, force: true });
  }
}

// Ctrl+C also reaches the child processes; main() then fails and cleans up.
process.on("SIGINT", () => (stopping = true));
process.on("SIGTERM", () => {
  stopping = true;
  for (const child of running) {
    child.kill();
  }
});

main().catch((error) => {
  // Playwright has already reported its failed tests.
  if (!error.message.includes(path.join(".bin", "playwright"))) {
    console.error(error.message);
  }
  process.exitCode = 1;
});
