export function isLocalImageSource(src) {
  return typeof src === "string" && src.startsWith("/") && !src.startsWith("//");
}
