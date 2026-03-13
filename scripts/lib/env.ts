import { readFileSync, writeFileSync, existsSync, copyFileSync } from "fs";
import { resolve } from "path";

const ROOT = resolve(import.meta.dirname, "../..");

export function writeEnvVar(key: string, value: string): void {
  const envPath = resolve(ROOT, ".env");
  const examplePath = resolve(ROOT, ".env.example");

  if (!existsSync(envPath)) {
    if (existsSync(examplePath)) {
      copyFileSync(examplePath, envPath);
      console.log("Created .env from .env.example");
    } else {
      writeFileSync(envPath, "");
    }
  }

  let content = readFileSync(envPath, "utf-8");
  const regex = new RegExp(`^${key}=.*$`, "m");

  if (regex.test(content)) {
    content = content.replace(regex, `${key}=${value}`);
  } else {
    content = content.trimEnd() + `\n${key}=${value}\n`;
  }

  writeFileSync(envPath, content);
  console.log(`Wrote ${key}=${value} to .env`);
}
