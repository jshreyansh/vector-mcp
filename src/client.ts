import { loadCredentials } from "./config.js";

export class VectorClient {
  private token: string;
  private baseUrl: string;
  private workspaceId: string;

  constructor() {
    const creds = loadCredentials();
    this.token = creds?.token ?? "";
    this.baseUrl = (creds?.vector_url ?? process.env.VECTOR_URL ?? "http://localhost:8000").replace(/\/$/, "");
    this.workspaceId = creds?.workspace_id ?? "";
  }

  get wsId(): string {
    return this.workspaceId;
  }

  async request<T>(
    method: string,
    path: string,
    body?: unknown,
    params?: Record<string, string | number | boolean | undefined>
  ): Promise<T> {
    if (!this.token) {
      throw new Error("Not authenticated. Run: npx @swishx/vector-mcp auth");
    }

    const url = new URL(`${this.baseUrl}/api/v1${path}`);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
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
            .map((e: { loc?: string[]; msg?: string }) =>
              `${(e.loc ?? []).slice(1).join(".")}: ${e.msg ?? "invalid"}`
            )
            .join("; ");
        } else if (typeof detail === "string") {
          msg = detail;
        }
      } catch {}
      throw new Error(msg);
    }

    if (res.status === 204) return undefined as T;
    return res.json() as Promise<T>;
  }

  get<T>(path: string, params?: Record<string, string | number | boolean | undefined>): Promise<T> {
    return this.request("GET", path, undefined, params);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request("POST", path, body);
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request("PATCH", path, body);
  }

  put<T>(path: string, body?: unknown): Promise<T> {
    return this.request("PUT", path, body);
  }

  delete<T>(path: string): Promise<T> {
    return this.request("DELETE", path);
  }
}
