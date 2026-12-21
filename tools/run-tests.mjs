import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const suite = process.env.BRIZNA_SUITE;
const groups = {
  guide: /^(field|matching|coat)-/,
  journey: /^(journey|album|distribution)-/,
  chat: /^(vera|chat|context|attachments)-/,
};
if (suite && ![...Object.keys(groups), "interface"].includes(suite))
  throw new Error("Unknown regression suite");
for (const name of readdirSync("tools")
  .filter((n) => n.endsWith("-test.cjs") || n === "chat-regression.cjs")
  .sort()) {
  const category =
    Object.keys(groups).find((key) => groups[key].test(name)) ?? "interface";
  if (suite && category !== suite) continue;
  console.log("→", name);
  const check = spawnSync(process.execPath, ["tools/" + name], {
    stdio: "inherit",
    timeout: 330000,
    cwd: root,
    env: { ...process.env, APP: root },
  });
  if (check.error) console.error(check.error);
  if (check.status !== 0) process.exitCode = 1;
}
