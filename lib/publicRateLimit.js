const buckets = new Map();

export function allowPublicSubmission(request, limit = 5, windowMs = 10 * 60 * 1000, scope = "") {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = (forwarded?.split(",")[0] || request.headers.get("x-real-ip") || "unknown").trim();
  const key = scope ? `${scope}:${ip}` : ip;
  const now = Date.now();
  const timestamps = (buckets.get(key) || []).filter((time) => now - time < windowMs);
  if (timestamps.length >= limit) {
    buckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  buckets.set(key, timestamps);
  if (buckets.size > 2000) {
    for (const [storedKey, storedTimes] of buckets) {
      if (!storedTimes.some((time) => now - time < windowMs)) buckets.delete(storedKey);
    }
  }
  return true;
}
