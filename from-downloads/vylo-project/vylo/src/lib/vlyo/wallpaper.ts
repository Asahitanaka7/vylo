export const DEFAULT_WALLPAPER_VIDEO = "/media/cherry-leaves-1080p.mp4";

const VIDEO_EXTENSION = /\.(mp4|webm|ogv)$/i;
const LOCAL_ORIGIN = "https://vlyo.invalid";

export function safeWallpaperVideoUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const candidate = value.trim();
  if (!candidate || candidate.includes("\\") || candidate.startsWith("//")) return null;

  try {
    const url = new URL(candidate, LOCAL_ORIGIN);
    const isLocalPath = candidate.startsWith("/");
    const rawPath = isLocalPath ? (candidate.split(/[?#]/, 1)[0] ?? "") : url.pathname;
    const decodedPath = decodeURIComponent(rawPath);
    const isLocalMedia =
      isLocalPath &&
      url.origin === LOCAL_ORIGIN &&
      decodedPath.startsWith("/media/") &&
      VIDEO_EXTENSION.test(decodedPath);
    const isHttps =
      candidate.startsWith("https://") &&
      url.protocol === "https:" &&
      !url.username &&
      !url.password;
    if ((!isLocalMedia && !isHttps) || !VIDEO_EXTENSION.test(url.pathname)) return null;
    if (
      decodedPath.includes("\\") ||
      decodedPath.split("/").some((part) => part === "." || part === "..")
    )
      return null;
    return candidate;
  } catch {
    return null;
  }
}
