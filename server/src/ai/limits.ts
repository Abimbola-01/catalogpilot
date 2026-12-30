import { AiError } from "./provider.js";

/** Counts every attempt, because a failed call can still cost money. Held in memory: a restart resets it. */
export function createLimiter(perMinute: number, perDay: number, now = Date.now) {
  let times: number[] = [];
  return () => {
    const t = now();
    times = times.filter((x) => t - x < 86_400_000);
    if (times.length >= perDay) throw new AiError(429, "The daily AI limit is reached.");
    if (times.filter((x) => t - x < 60_000).length >= perMinute) throw new AiError(429, "Too many requests. Wait a minute.");
    times.push(t);
  };
}
