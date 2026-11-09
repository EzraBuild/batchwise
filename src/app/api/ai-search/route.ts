import { AiSearchError, interpretQuery } from "@/lib/ai-search";

/*
 * POST { query } -> { filters, summary }
 *
 * Public endpoint backed by a paid model, so it is guarded: short queries
 * only, a per-IP rate limit, and a small in-memory cache for repeats. These
 * are best-effort per server instance; for hard limits, add a Vercel Firewall
 * rate-limit rule and an AI Gateway budget.
 */

const MAX_QUERY = 200;
const WINDOW_MS = 60_000;
const PER_IP = 8;

const hits = new Map<string, number[]>();
const cache = new Map<string, { filters: unknown; summary: string }>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > PER_IP;
}

export async function POST(request: Request) {
  let query = "";
  try {
    const body = (await request.json()) as { query?: unknown };
    query = typeof body.query === "string" ? body.query.trim().replace(/\s+/g, " ") : "";
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (query.length < 3) return Response.json({ error: "Type a few more words." }, { status: 400 });
  if (query.length > MAX_QUERY) return Response.json({ error: `Keep it under ${MAX_QUERY} characters.` }, { status: 400 });

  const key = query.toLowerCase();
  const cached = cache.get(key);
  if (cached) return Response.json(cached);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) {
    return Response.json({ error: "Too many AI searches. Wait a minute and try again." }, { status: 429 });
  }

  try {
    const result = await interpretQuery(query);
    cache.set(key, result);
    if (cache.size > 300) cache.delete(cache.keys().next().value!);
    return Response.json(result);
  } catch (err) {
    if (err instanceof AiSearchError) return Response.json({ error: err.message }, { status: err.status });
    console.error("[ai-search]", err);
    return Response.json({ error: "Something went wrong." }, { status: 500 });
  }
}
