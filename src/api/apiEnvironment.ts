const PRODUCTION_API = "https://onboarding-backend-9uf0.onrender.com/api";

function isLocalHost(host: string) {
  if (host === "localhost" || host === "[::1]") return true;
  const parts = host.split(".").map(Number);
  if (!/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(host) || parts.some(n => n < 0 || n > 255)) return false;
  return parts[0] === 127 || parts[0] === 10 ||
    (parts[0] === 192 && parts[1] === 168) ||
    (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31);
}

export function resolveApiUrl(development: boolean, mode?: string, configured?: string): string {
  if (development || mode === "local") {
    if (mode && mode !== "local") throw new Error("Development builds require local API mode.");
    try {
      // React Native's URL implementation differs from Node's. Accept only
      // literal loopback/private IPv4 hosts and a canonical API path.
      const match = /^(https?):\/\/(localhost|\[::1\]|[0-9.]+)(?::([0-9]{1,5}))?\/api\/?$/.exec(configured || "");
      if (!match || !isLocalHost(match[2]) ||
          (match[3] && (Number(match[3]) < 1 || Number(match[3]) > 65535))) {
        throw new Error("invalid URL");
      }
      return configured!.replace(/\/$/, "");
    } catch {
      throw new Error("Local API configuration required. Use your laptop's private IP and /api.");
    }
  }
  if (mode !== "production") throw new Error("API environment not configured. Select a build environment.");
  if (configured && configured.replace(/\/$/, "") !== PRODUCTION_API) throw new Error("Unexpected production API URL.");
  return PRODUCTION_API;
}

export function isProductionApi(development: boolean, mode?: string) {
  return !development && mode === "production";
}
