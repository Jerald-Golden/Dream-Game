/** API / Socket base URL. Empty string uses the Vite dev proxy (same origin). */
export function getServerUrl(): string {
    const url = import.meta.env.VITE_DREAMSERVER_URL as string | undefined;
    if (!url || url === "your-url-from-server") {
        return "";
    }
    return url.replace(/\/$/, "");
}