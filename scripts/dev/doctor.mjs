import { access, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const checks = [];
const major = Number(process.versions.node.split(".")[0]);
checks.push({ name: "Node.js 20+", ok: major >= 20, detail: process.version });

for (const [name, command, args] of [
  ["npm", "npm", ["--version"]],
  ["Docker", "docker", ["--version"]]
]) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  checks.push({
    name,
    ok: result.status === 0,
    detail: (result.stdout || result.stderr || "not found").trim()
  });
}

try {
  await access(".env.local");
  checks.push({ name: ".env.local", ok: true, detail: "present" });

  const localEnvironment = await readFile(".env.local", "utf8");
  for (const key of ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]) {
    const isSet = localEnvironment
      .split(/\r?\n/)
      .some((line) => new RegExp(`^${key}=.+`).test(line.trim()));
    checks.push({ name: key, ok: isSet, detail: isSet ? "set" : "missing" });
  }
} catch {
  checks.push({ name: ".env.local", ok: false, detail: "missing; run npm run dev:setup" });
}

for (const check of checks) {
  console.log(`${check.ok ? "✓" : "✗"} ${check.name}: ${check.detail}`);
}

if (checks.some((check) => !check.ok)) process.exitCode = 1;
