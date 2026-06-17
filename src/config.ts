import fs from "fs";
import os from "os";
import path from "path";

const CREDENTIALS_PATH = path.join(os.homedir(), ".vector", "credentials.json");

export interface Credentials {
  token: string;
  workspace_id: string;
  member_name?: string;
  vector_url: string;
}

export function loadCredentials(): Credentials | null {
  const envToken = process.env.VECTOR_API_TOKEN;
  const envUrl = process.env.VECTOR_URL ?? "https://vector.benplat.in";
  const envWorkspace = process.env.VECTOR_WORKSPACE_ID ?? "";

  if (envToken) {
    return { token: envToken, workspace_id: envWorkspace, vector_url: envUrl };
  }

  if (!fs.existsSync(CREDENTIALS_PATH)) return null;

  try {
    const raw = fs.readFileSync(CREDENTIALS_PATH, "utf8");
    return JSON.parse(raw) as Credentials;
  } catch {
    return null;
  }
}

export function saveCredentials(creds: Credentials): void {
  const dir = path.dirname(CREDENTIALS_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(CREDENTIALS_PATH, JSON.stringify(creds, null, 2), { mode: 0o600 });
}

export function clearCredentials(): void {
  if (fs.existsSync(CREDENTIALS_PATH)) fs.unlinkSync(CREDENTIALS_PATH);
}

export function getCredentialsPath(): string {
  return CREDENTIALS_PATH;
}
