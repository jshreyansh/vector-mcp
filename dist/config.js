"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadCredentials = loadCredentials;
exports.saveCredentials = saveCredentials;
exports.clearCredentials = clearCredentials;
exports.getCredentialsPath = getCredentialsPath;
const fs_1 = __importDefault(require("fs"));
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const CREDENTIALS_PATH = path_1.default.join(os_1.default.homedir(), ".vector", "credentials.json");
function loadCredentials() {
    const envToken = process.env.VECTOR_API_TOKEN;
    const envUrl = process.env.VECTOR_URL ?? "https://vector.benplat.in";
    const envWorkspace = process.env.VECTOR_WORKSPACE_ID ?? "";
    if (envToken) {
        return { token: envToken, workspace_id: envWorkspace, vector_url: envUrl };
    }
    if (!fs_1.default.existsSync(CREDENTIALS_PATH))
        return null;
    try {
        const raw = fs_1.default.readFileSync(CREDENTIALS_PATH, "utf8");
        return JSON.parse(raw);
    }
    catch {
        return null;
    }
}
function saveCredentials(creds) {
    const dir = path_1.default.dirname(CREDENTIALS_PATH);
    if (!fs_1.default.existsSync(dir))
        fs_1.default.mkdirSync(dir, { recursive: true });
    fs_1.default.writeFileSync(CREDENTIALS_PATH, JSON.stringify(creds, null, 2), { mode: 0o600 });
}
function clearCredentials() {
    if (fs_1.default.existsSync(CREDENTIALS_PATH))
        fs_1.default.unlinkSync(CREDENTIALS_PATH);
}
function getCredentialsPath() {
    return CREDENTIALS_PATH;
}
