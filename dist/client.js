"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VectorClient = void 0;
const config_js_1 = require("./config.js");
class VectorClient {
    token;
    baseUrl;
    workspaceId;
    constructor() {
        const creds = (0, config_js_1.loadCredentials)();
        this.token = creds?.token ?? "";
        this.baseUrl = (creds?.vector_url ?? process.env.VECTOR_URL ?? "http://localhost:8000").replace(/\/$/, "");
        this.workspaceId = creds?.workspace_id ?? "";
    }
    get wsId() {
        return this.workspaceId;
    }
    async request(method, path, body, params) {
        if (!this.token) {
            throw new Error("Not authenticated. Run: npx @swishx/vector-mcp auth");
        }
        const url = new URL(`${this.baseUrl}/api/v1${path}`);
        if (params) {
            for (const [k, v] of Object.entries(params)) {
                if (v !== undefined && v !== null)
                    url.searchParams.set(k, String(v));
            }
        }
        const res = await fetch(url.toString(), {
            method,
            headers: {
                Authorization: `Bearer ${this.token}`,
                "Content-Type": "application/json",
            },
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        if (!res.ok) {
            const text = await res.text().catch(() => "");
            let msg = `HTTP ${res.status}`;
            try {
                const parsed = JSON.parse(text);
                const detail = parsed.detail ?? parsed.message;
                if (Array.isArray(detail)) {
                    // Pydantic v2 validation errors: [{loc, msg, type}, ...]
                    msg = detail
                        .map((e) => `${(e.loc ?? []).slice(1).join(".")}: ${e.msg ?? "invalid"}`)
                        .join("; ");
                }
                else if (typeof detail === "string") {
                    msg = detail;
                }
            }
            catch { }
            throw new Error(msg);
        }
        if (res.status === 204)
            return undefined;
        return res.json();
    }
    get(path, params) {
        return this.request("GET", path, undefined, params);
    }
    post(path, body) {
        return this.request("POST", path, body);
    }
    patch(path, body) {
        return this.request("PATCH", path, body);
    }
    put(path, body) {
        return this.request("PUT", path, body);
    }
    delete(path) {
        return this.request("DELETE", path);
    }
}
exports.VectorClient = VectorClient;
