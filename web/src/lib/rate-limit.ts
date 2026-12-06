interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  if (!entry || now > entry.resetTime) {
    // New window
    const newEntry: RateLimitEntry = {
      count: 1,
      resetTime: now + config.windowMs,
    };
    rateLimitStore.set(identifier, newEntry);
    return { allowed: true, remaining: config.maxRequests - 1, resetTime: newEntry.resetTime };
  }

  if (entry.count >= config.maxRequests) {
    return { allowed: false, remaining: 0, resetTime: entry.resetTime };
  }

  entry.count++;
  return { allowed: true, remaining: config.maxRequests - entry.count, resetTime: entry.resetTime };
}

export function getRateLimitHeaders(
  identifier: string,
  config: RateLimitConfig
): Record<string, string> {
  const { allowed, remaining, resetTime } = checkRateLimit(identifier, config);
  const secondsUntilReset = Math.ceil((resetTime - Date.now()) / 1000);
  return {
    "X-RateLimit-Limit": config.maxRequests.toString(),
    "X-RateLimit-Remaining": remaining.toString(),
    "X-RateLimit-Reset": secondsUntilReset.toString(),
    "X-RateLimit-Limited": allowed ? "false" : "true",
  };
}

const DEFAULT_CONFIG: RateLimitConfig = {
  maxRequests: 30,
  windowMs: 60_000, // 1 minute
};

export function createRateLimiter(config: Partial<RateLimitConfig> = {}) {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };
  return (identifier: string) => checkRateLimit(identifier, finalConfig);
}

export const draftGenerationRateLimiter = createRateLimiter({
  maxRequests: 20,
  windowMs: 60_000,
});

export const simulateReplyRateLimiter = createRateLimiter({
  maxRequests: 30,
  windowMs: 60_000,
});

export const csvImportRateLimiter = createRateLimiter({
  maxRequests: 5,
  windowMs: 60_000,
});