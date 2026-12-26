import { spawn } from "node:child_process";

const port = process.env.PORT || "3100";
const base = process.env.BASE_URL || `http://127.0.0.1:${port}`;
const server = process.env.BASE_URL
  ? null
  : spawn("npx", ["next", "start", "-p", port], { stdio: "ignore" });

async function check(path, predicate = () => true, label = path) {
  const res = await fetch(base + path);
  const body = await res.text();
  if (res.status !== 200 || !predicate(body)) {
    throw new Error(`${label} (HTTP ${res.status})`);
  }
}

try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(base)).status === 200) { ready = true; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!ready) throw new Error("server not ready — run npm run build first");
  await check("/", (html) => html.includes("Project ready!") && html.includes("Button"), "home page");
  await check("/favicon.ico", undefined, "favicon");
  console.log(`PASS ${base}`);
} catch (err) {
  console.log(`FAIL ${err.message}`);
  process.exitCode = 1;
} finally {
  server?.kill("SIGTERM");
}
