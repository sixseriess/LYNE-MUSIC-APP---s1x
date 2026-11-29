const TOKEN_KEY = "lyne_social_access_token_v1";
const URL_KEY = "lyne_social_api_url_v1";
const configuredUrl = (import.meta.env.VITE_SOCIAL_API_URL as string | undefined)?.trim().replace(/\/+$/, "") || "https://lyne-api.nealeadam10.workers.dev";

export function getSocialApiUrl() {
  if (typeof localStorage !== "undefined") {
    const saved = localStorage.getItem(URL_KEY)?.trim().replace(/\/+$/, "");
    if (saved) return saved;
  }
  return configuredUrl;
}
export function setSocialApiUrl(value: string) {
  const clean = value.trim().replace(/\/+$/, "");
  if (!/^https:\/\//i.test(clean)) throw new Error("Use the HTTPS URL of the LYNE API Worker.");
  localStorage.setItem(URL_KEY, clean);
}
export function socialMediaUrl(path?: string) {
  if (!path) return "";
  if (/^https?:\\/\\//i.test(path)) return path;
  const base = getSocialApiUrl();
  return base ? base + (path.startsWith("/") ? path : "/" + path) : "";
}

export function getSocialToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}
export function setSocialToken(value: string) {
  if (value) localStorage.setItem(TOKEN_KEY, value);
  else localStorage.removeItem(TOKEN_KEY);
}
export async function socialRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = getSocialApiUrl();
  if (!base) throw new Error("Add the LYNE API Worker URL to connect your social account.");
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json");
  const token = getSocialToken();
  if (token) headers.set("authorization", `Bearer ${token}`);
  const response = await fetch(base + path, { ...init, headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : `LYNE API error (${response.status}).`);
  return body as T;
}
export async function socialAuth(mode: "login" | "register", payload: Record<string,string>) {
  const result = await socialRequest<{accessToken:string;user:{id:string;username:string}}>(`/v1/auth/${mode}`, {
    method: "POST", body: JSON.stringify(payload),
  });
  setSocialToken(result.accessToken);
  return result.user;
}
export function disconnectSocialAccount() { setSocialToken(""); }
