// One Android beta APK. The signing certificate is public. This packaging
// deters casual string searches only and is NOT a replacement for a backend.
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const [dest, cert] = process.argv.slice(2);
if (!dest || !cert) throw Error("Falta el certificado de firma.");
async function prepare() {
  const secret = process.env.OPENROUTER_API_KEY?.trim() || "";
  if (!/^sk-or-v1-[a-f0-9]{64}$/.test(secret))
    throw Error("Formato de clave no válido.");
  let response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/key", {
      headers: { Authorization: "Bearer " + secret },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw Error("No se pudo verificar la clave en OpenRouter.");
  }
  if (!response.ok)
    throw Error(
      "OpenRouter no ha validado la clave (HTTP " + response.status + ").",
    );
  const { data } = await response.json();
  if (
    typeof data.limit !== "number" ||
    data.limit <= 0 ||
    data.limit > 5 ||
    data.limit_reset !== "monthly" ||
    typeof data.limit_remaining !== "number" ||
    data.limit_remaining <= 0
  )
    throw Error(
      "La clave debe tener un límite de gasto activo con saldo disponible.",
    );
  if (data.is_management_key)
    throw Error("Usa una clave de inferencia, no de administración.");
  console.log(
    "OpenRouter ha validado la clave y su límite de gasto. Reinicio: " +
      (data.limit_reset || "ninguno") +
      ".",
  );
  const nonce = randomBytes(12);
  const wrappingKey = createHash("sha256")
    .update(readFileSync(cert))
    .update(nonce)
    .digest();
  const cipher = createCipheriv("aes-256-gcm", wrappingKey, nonce);
  cipher.setAAD(Buffer.from("es.brizna.campo/vera-beta-v1"));
  const blob = Buffer.concat([
    nonce,
    cipher.update(secret, "utf8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  mkdirSync(dirname(dest), { recursive: true, mode: 0o700 });
  writeFileSync(dest, blob, { mode: 0o600 });
}
prepare().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
