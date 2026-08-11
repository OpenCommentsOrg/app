import { copyFile, access } from "node:fs/promises";
import { spawnSync } from "node:child_process";

try {
  await access(".env.local");
  console.log("Preserved existing .env.local");
} catch {
  await copyFile(".env.example", ".env.local");
  console.log("Created .env.local from .env.example");
}

for (const args of [["supabase", "start"], ["supabase", "db", "reset"]]) {
  const result = spawnSync("npx", args, { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log("Database ready. Run: npm run dev");
console.log("Seeded discussion: http://localhost:3000/d/tiktok/7000000000000000000");
