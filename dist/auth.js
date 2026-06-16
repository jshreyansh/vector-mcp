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
const config_js_1 = require("./config.js");
const DEFAULT_URL = "http://localhost:8000";
const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 300;
// Detect how this CLI was invoked so we write a stable command into the config.
// bunx puts packages in a temp dir containing "bunx-" → write "bunx vector-mcp"
// npx puts packages in an npm cache containing "_npx" or ".npm" → write "npx -y vector-mcp"
// bun run /abs/path (local dev) → write bun + absolute path
function getMcpCommand() {
    const argv1 = process.argv[1] ?? "";
    const isBunx = argv1.includes("bunx-") || argv1.includes(".bun/install");
    const isNpx = argv1.includes("_npx") || argv1.includes(".npm") || argv1.includes("npx");
    if (isBunx) {
        return { command: "bunx", args: ["vector-mcp"] };
    }
    if (isNpx) {
        return { command: "npx", args: ["-y", "vector-mcp"] };
    }
    // Local dev — use the bun/node binary + absolute path to this script
    return {
        command: process.execPath,
        args: ["run", path_1.default.resolve(argv1)],
    };
}
function injectClaudeCodeConfig() {
    // Claude Code reads MCP servers from ~/.claude.json (user scope), not settings.json
    const claudeJsonPath = path_1.default.join(os_1.default.homedir(), ".claude.json");
    try {
        let config = {};
        if (fs_1.default.existsSync(claudeJsonPath)) {
            const raw = fs_1.default.readFileSync(claudeJsonPath, "utf8");
            config = JSON.parse(raw);
        }
        const { command, args } = getMcpCommand();
        const mcpServers = (config.mcpServers ?? {});
        mcpServers["vector"] = { command, args };
        config.mcpServers = mcpServers;
        fs_1.default.writeFileSync(claudeJsonPath, JSON.stringify(config, null, 2) + "\n");
        return true;
    }
    catch {
        return false;
    }
}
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
async function runAuth(vectorUrl) {
    const url = (vectorUrl ?? process.env.VECTOR_URL ?? DEFAULT_URL).replace(/\/$/, "");
    const existing = (0, config_js_1.loadCredentials)();
    if (existing?.token) {
        // Already authenticated — still update the Claude Code config in case it's stale or broken
        process.stdout.write("Already authenticated");
        if (existing.member_name)
            process.stdout.write(` as ${existing.member_name}`);
        process.stdout.write(".\n");
        const injected = injectClaudeCodeConfig();
        if (injected) {
            process.stdout.write("Claude Code config updated. Restart Claude Code to apply.\n");
        }
        process.stdout.write("Run 'vector-mcp revoke' first to switch accounts.\n");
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
            const injected = injectClaudeCodeConfig();
            if (injected) {
                process.stdout.write(`\nClaude Code configured automatically.\n`);
                process.stdout.write(`Restart Claude Code and you're ready — all 26 Vector tools will be available.\n`);
            }
            else {
                process.stdout.write(`\nCould not auto-configure Claude Code. Add this to ~/.claude/settings.json manually:\n`);
                const { command, args } = getMcpCommand();
                process.stdout.write(JSON.stringify({ mcpServers: { vector: { command, args } } }, null, 2) + "\n");
            }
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
        process.stdout.write("Not authenticated. Run: vector-mcp auth\n");
        return;
    }
    process.stdout.write(`Authenticated\n`);
    if (creds.member_name)
        process.stdout.write(`  User:      ${creds.member_name}\n`);
    if (creds.workspace_id)
        process.stdout.write(`  Workspace: ${creds.workspace_id}\n`);
    process.stdout.write(`  URL:       ${creds.vector_url}\n`);
    const settingsPath = path_1.default.join(os_1.default.homedir(), ".claude", "settings.json");
    if (fs_1.default.existsSync(settingsPath)) {
        try {
            const s = JSON.parse(fs_1.default.readFileSync(settingsPath, "utf8"));
            const configured = !!(s?.mcpServers?.vector);
            process.stdout.write(`  Claude Code: ${configured ? "configured" : "not configured (run auth to fix)"}\n`);
        }
        catch { }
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
