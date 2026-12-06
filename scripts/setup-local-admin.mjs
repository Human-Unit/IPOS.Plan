import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

const envFile = new URL("../.env.local", import.meta.url);
const contents = [
  "# Local IPOS.Plan admin credentials",
  `IPOS_ADMIN_PASSWORD=${randomBytes(24).toString("base64url")}`,
  `IPOS_ADMIN_SESSION_SECRET=${randomBytes(48).toString("base64url")}`,
  "",
].join("\n");

try {
  writeFileSync(envFile, contents, { flag: "wx", mode: 0o600 });
  console.log("Created .env.local. Read IPOS_ADMIN_PASSWORD from that file and restart the local server.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  const settings = parseEnv(readFileSync(envFile, "utf8"));
  const passwordLength = settings.IPOS_ADMIN_PASSWORD?.length ?? 0;
  const secretLength = settings.IPOS_ADMIN_SESSION_SECRET?.length ?? 0;
  if (passwordLength >= 24 && passwordLength <= 256 && secretLength >= 48) {
    console.log("Local admin credentials are already configured in .env.local.");
  } else {
    console.error("Add a 24–256 character IPOS_ADMIN_PASSWORD and a separate IPOS_ADMIN_SESSION_SECRET of at least 48 characters to the existing .env.local.");
    process.exitCode = 1;
  }
}
