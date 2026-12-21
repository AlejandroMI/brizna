import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
for (const name of readdirSync("tools")
  .filter((n) => n.endsWith("-test.cjs") || n === "chat-regression.cjs")
  .sort()) {
  console.log("→", name);
  const check = spawnSync(process.execPath, ["tools/" + name], {
    stdio: "inherit",
    cwd: root,
    env: { ...process.env, APP: root },
  });
  if (check.status !== 0) process.exitCode = 1;
}
