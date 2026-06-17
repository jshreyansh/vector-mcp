"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runAuth = runAuth;
exports.runStatus = runStatus;
exports.runRevoke = runRevoke;
const fs_1 = __importDefault(require("fs"));
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
const config_js_1 = require("./config.js");
const DEFAULT_URL = "https://vector.benplat.in";
const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 300;
const VECTOR_ENTRY = { command: "npx", args: ["-y", "vector-mcp"] };
const FALLBACK_CMD = "claude mcp add vector -s user -- npx -y vector-mcp";
function checkNodeInstalled() {
    try {
        (0, child_process_1.execFileSync)("npx", ["--version"], { stdio: "ignore", timeout: 5000 });
    }
    catch {
        process.stderr.write("Node.js is required but not installed.\n\n");
        if (process.platform === "darwin") {
            process.stderr.write("Install it with Homebrew:\n  brew install node\n\n");
            process.stderr.write("Don't have Homebrew? Install Node via nvm:\n");
            process.stderr.write("  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash\n");
            process.stderr.write("  nvm install node\n\n");
        }
        else {
            process.stderr.write("Download Node.js from: https://nodejs.org\n\n");
        }
        process.stderr.write("Then run: npx vector-mcp auth\n");
        process.exit(1);
    }
}
function getClients() {
    const home = os_1.default.homedir();
    const isWin = process.platform === "win32";
    return [
        {
            name: "Cursor",
            configPath: path_1.default.join(home, ".cursor", "mcp.json"),
            write: (c) => ({ ...c, mcpServers: { ...(c.mcpServers ?? {}), vector: VECTOR_ENTRY } }),
        },
        {
            name: "Windsurf",
            configPath: path_1.default.join(home, ".codeium", "windsurf", "mcp_config.json"),
            write: (c) => ({ ...c, mcpServers: { ...(c.mcpServers ?? {}), vector: VECTOR_ENTRY } }),
        },
        {
            name: "Claude Desktop",
            configPath: isWin
                ? path_1.default.join(process.env.APPDATA ?? home, "Claude", "claude_desktop_config.json")
                : path_1.default.join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json"),
            write: (c) => ({ ...c, mcpServers: { ...(c.mcpServers ?? {}), vector: VECTOR_ENTRY } }),
        },
        {
            name: "Zed",
            configPath: path_1.default.join(home, ".config", "zed", "settings.json"),
            write: (c) => ({
                ...c,
                context_servers: {
                    ...(c.context_servers ?? {}),
                    "vector-mcp": { command: { path: "npx", args: ["-y", "vector-mcp"] } },
                },
            }),
        },
        {
            name: "OpenCode",
            configPath: path_1.default.join(home, ".config", "opencode", "opencode.json"),
            write: (c) => ({
                ...c,
                mcp: {
                    ...(c.mcp ?? {}),
                    vector: { type: "local", command: ["npx", "-y", "vector-mcp"] },
                },
            }),
        },
    ];
}
function injectClient(client) {
    try {
        const dir = path_1.default.dirname(client.configPath);
        // Only configure if the client is installed (its config dir exists)
        if (!fs_1.default.existsSync(dir))
            return false;
        let existing = {};
        if (fs_1.default.existsSync(client.configPath)) {
            try {
                existing = JSON.parse(fs_1.default.readFileSync(client.configPath, "utf8"));
            }
            catch {
                // Unreadable config — don't overwrite
                return false;
            }
        }
        const updated = client.write(existing);
        fs_1.default.writeFileSync(client.configPath, JSON.stringify(updated, null, 2) + "\n");
        return true;
    }
    catch {
        return false;
    }
}
function registerClaudeCode() {
    try {
        (0, child_process_1.execFileSync)("claude", ["mcp", "add", "vector", "-s", "user", "--", "npx", "-y", "vector-mcp"], {
            stdio: "ignore",
            timeout: 10000,
        });
        return true;
    }
    catch {
        return false;
    }
}
function registerAllClients() {
    const configured = [];
    // Claude Code — use the CLI, not file manipulation
    if (registerClaudeCode())
        configured.push("Claude Code");
    // All other clients — detect by directory existence, inject config
    for (const client of getClients()) {
        if (injectClient(client))
            configured.push(client.name);
    }
    return { configured, manual: configured.length === 0 };
}
// ── Auth helpers ──────────────────────────────────────────────────────────────
async function requestDeviceCode(vectorUrl) {
    const res = await fetch(`${vectorUrl}/api/v1/auth/device/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Failed to start auth: ${text}`);
    }
    return res.json();
}
async function pollDeviceStatus(vectorUrl, code) {
    const res = await fetch(`${vectorUrl}/api/v1/auth/device/status/${code}`);
    if (res.status === 410)
        return { status: "expired" };
    if (!res.ok)
        return { status: "error" };
    return res.json();
}
async function getWorkspaceInfo(vectorUrl, token) {
    const res = await fetch(`${vectorUrl}/api/v1/workspaces`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok)
        return { workspace_id: "" };
    const workspaces = await res.json();
    const workspace_id = workspaces[0]?.id ?? "";
    let member_name;
    if (workspace_id) {
        const meRes = await fetch(`${vectorUrl}/api/v1/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (meRes.ok) {
            const me = await meRes.json();
            member_name = me.name;
        }
    }
    return { workspace_id, member_name };
}
function printRegistrationResult(configured, manual) {
    if (configured.length > 0) {
        process.stdout.write(`Configured: ${configured.join(", ")}\n`);
        process.stdout.write("Restart your agent to apply.\n");
    }
    if (manual) {
        process.stdout.write(`\nNo agents detected. Add manually:\n  ${FALLBACK_CMD}\n`);
    }
}
// ── Commands ──────────────────────────────────────────────────────────────────
async function runAuth(vectorUrl) {
    checkNodeInstalled();
    const url = (vectorUrl ?? process.env.VECTOR_URL ?? DEFAULT_URL).replace(/\/$/, "");
    const existing = (0, config_js_1.loadCredentials)();
    if (existing?.token) {
        process.stdout.write("Already authenticated");
        if (existing.member_name)
            process.stdout.write(` as ${existing.member_name}`);
        process.stdout.write(".\n");
        const { configured, manual } = registerAllClients();
        printRegistrationResult(configured, manual);
        return;
    }
    process.stdout.write(`Connecting to ${url}...\n`);
    const { code, verification_url } = await requestDeviceCode(url);
    process.stdout.write(`\nOpen this URL in your browser:\n  ${verification_url}\n`);
    process.stdout.write(`\nEnter this code when prompted:\n  ${code}\n\n`);
    process.stdout.write("Waiting for approval...\n");
    for (let i = 0; i < MAX_POLLS; i++) {
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
        const result = await pollDeviceStatus(url, code);
        if (result.status === "approved" && result.token) {
            const { workspace_id, member_name } = await getWorkspaceInfo(url, result.token);
            (0, config_js_1.saveCredentials)({ token: result.token, workspace_id, member_name, vector_url: url });
            process.stdout.write(`\nAuthenticated${member_name ? ` as ${member_name}` : ""}.\n`);
            const { configured, manual } = registerAllClients();
            printRegistrationResult(configured, manual);
            return;
        }
        if (result.status === "expired") {
            process.stderr.write("Code expired. Run auth again.\n");
            process.exit(1);
        }
    }
    process.stderr.write("Timed out waiting for approval.\n");
    process.exit(1);
}
function runStatus() {
    const creds = (0, config_js_1.loadCredentials)();
    if (!creds?.token) {
        process.stdout.write("Not authenticated. Run: npx vector-mcp auth\n");
        return;
    }
    process.stdout.write("Authenticated\n");
    if (creds.member_name)
        process.stdout.write(`  User:      ${creds.member_name}\n`);
    if (creds.workspace_id)
        process.stdout.write(`  Workspace: ${creds.workspace_id}\n`);
    process.stdout.write(`  URL:       ${creds.vector_url}\n`);
    // Check each known client
    const home = os_1.default.homedir();
    const checks = [
        ["Claude Code", path_1.default.join(home, ".claude.json"), "mcpServers.vector"],
        ["Cursor", path_1.default.join(home, ".cursor", "mcp.json"), "mcpServers.vector"],
        ["Windsurf", path_1.default.join(home, ".codeium", "windsurf", "mcp_config.json"), "mcpServers.vector"],
        ["Claude Desktop", path_1.default.join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json"), "mcpServers.vector"],
        ["Zed", path_1.default.join(home, ".config", "zed", "settings.json"), "context_servers.vector-mcp"],
        ["OpenCode", path_1.default.join(home, ".config", "opencode", "opencode.json"), "mcp.vector"],
    ];
    for (const [name, filePath, keyPath] of checks) {
        if (!fs_1.default.existsSync(filePath))
            continue;
        try {
            const s = JSON.parse(fs_1.default.readFileSync(filePath, "utf8"));
            const keys = keyPath.split(".");
            const configured = keys.reduce((obj, k) => obj?.[k], s) != null;
            process.stdout.write(`  ${name}: ${configured ? "configured" : "not configured"}\n`);
        }
        catch {
            // skip unreadable configs
        }
    }
}
async function runRevoke(vectorUrl) {
    const creds = (0, config_js_1.loadCredentials)();
    if (!creds?.token) {
        process.stdout.write("Not authenticated.\n");
        return;
    }
    const url = (vectorUrl ?? creds.vector_url ?? DEFAULT_URL).replace(/\/$/, "");
    try {
        const tokensRes = await fetch(`${url}/api/v1/auth/tokens`, {
            headers: { Authorization: `Bearer ${creds.token}` },
        });
        if (tokensRes.ok) {
            const tokens = await tokensRes.json();
            for (const t of tokens.filter((t) => t.name === "MCP Device Token")) {
                await fetch(`${url}/api/v1/auth/tokens/${t.id}`, {
                    method: "DELETE",
                    headers: { Authorization: `Bearer ${creds.token}` },
                });
            }
        }
    }
    catch { }
    (0, config_js_1.clearCredentials)();
    process.stdout.write("Credentials removed. You are now logged out.\n");
}
