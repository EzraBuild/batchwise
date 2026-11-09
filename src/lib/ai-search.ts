import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { getVercelOidcToken } from "@vercel/oidc";
import { z } from "zod";
import { STATUSES, TEAM_SIZES } from "./constants";
import { getCompanies, getDataset, getIndustries } from "./data";
import type { Filters, SortId } from "./filters";
import { countBy, top, trendEndYear } from "./stats";

/*
 * Natural-language search: Claude turns a sentence like "fintech startups in
 * Africa that are hiring" into the same filters the explorer UI uses.
 *
 * It is off unless credentials are configured (the "Ask AI" button is hidden):
 *   ANTHROPIC_API_KEY, or AI_SEARCH_PROVIDER=anthropic -> Claude API directly
 *     (the SDK also picks up an `ant auth login` profile, handy locally)
 *   AI_GATEWAY_API_KEY, or AI_SEARCH_PROVIDER=gateway  -> Vercel AI Gateway; with no
 *     key it authenticates with the deployment's OIDC token (needs paid gateway credits)
 */

export function aiSearchEnabled() {
  const p = process.env.AI_SEARCH_PROVIDER;
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.AI_GATEWAY_API_KEY || p === "anthropic" || p === "gateway");
}

const GATEWAY_URL = "https://ai-gateway.vercel.sh";
const SIZE_IDS = TEAM_SIZES.map((s) => s.id) as [string, ...string[]];

const Interpretation = z.object({
  summary: z.string().describe("One short plain-English phrase restating the search, e.g. 'Fintech startups in Africa that are hiring'."),
  q: z.string().describe("Leftover keywords for full-text search over names, one-liners and cities. Empty string when the filters already capture the request."),
  industries: z.array(z.string()),
  subindustries: z.array(z.string()),
  regions: z.array(z.string()),
  countries: z.array(z.string()),
  tags: z.array(z.string()),
  statuses: z.array(z.enum(STATUSES as [string, ...string[]])),
  teamSizes: z.array(z.enum(SIZE_IDS)),
  yearFrom: z.number().int().nullable(),
  yearTo: z.number().int().nullable(),
  hiring: z.boolean(),
  topCompany: z.boolean(),
  remote: z.boolean(),
  nonprofit: z.boolean(),
  justAdded: z.boolean(),
  sort: z.enum(["relevance", "newest", "oldest", "added", "team", "name"]),
});
type Interpretation = z.infer<typeof Interpretation>;

interface Vocab {
  industries: string[];
  subindustries: string[];
  regions: string[];
  countries: string[];
  tags: string[];
  minYear: number;
  maxYear: number;
}

let vocab: Vocab | null = null;
let systemPrompt: string | null = null;

function getVocab(): Vocab {
  if (vocab) return vocab;
  const all = getCompanies();
  const years = all.map((c) => c.year).filter((y): y is number => !!y);
  vocab = {
    industries: getIndustries().map((i) => i.name),
    subindustries: getIndustries().flatMap((i) => i.subindustries.map((s) => s.name)),
    regions: top(countBy(all, (c) => c.region), 50).map((d) => d.label),
    countries: top(countBy(all, (c) => c.country), 200).map((d) => d.label),
    tags: top(countBy(all, (c) => c.tags), 500).map((d) => d.label),
    minYear: Math.min(...years),
    maxYear: trendEndYear(all),
  };
  return vocab;
}

/** Deterministic, so the prompt prefix stays byte-identical and cacheable. */
function getSystemPrompt(): string {
  if (systemPrompt) return systemPrompt;
  const v = getVocab();
  const industryLines = getIndustries()
    .map((i) => `- ${i.name}${i.subindustries.length ? `: ${i.subindustries.map((s) => s.name).join("; ")}` : ""}`)
    .join("\n");
  systemPrompt = `You turn a natural-language search over the Y Combinator startup directory into structured filters for a search UI. The directory covers YC batches from ${v.minYear} to ${v.maxYear}.

How the filters work: values inside one list are OR'ed; different fields are AND'ed. Return empty lists, null years and false flags for anything the user didn't ask about.

Rules:
- Use only values from the vocabularies below, spelled exactly. If no value fits an idea, leave that list empty and put the idea in "q" instead.
- Prefer filters over "q". Pick the one to three most relevant tags rather than every loosely related one, so results aren't narrowed by accident.
- Pick an industry or subindustry only when the user names a sector; a product type ("AI agents", "dev tools") is usually a tag.
- Continents and broad areas go in "regions"; named countries go in "countries". City names go in "q".
- Years mean the YC batch year. "Recent" or "new" means yearFrom ${v.maxYear - 1}. Decades map to ranges, for example "2010s" is 2010 to 2019.
- "Hiring" sets hiring. "Successful", "top" or "unicorns" sets topCompany. "Exited" means statuses Acquired and Public. "Acquired", "public/IPO", "dead/shut down" map to Acquired, Public and Inactive. "Remote" sets remote. "Nonprofit" sets nonprofit. "Just added" or "latest additions" sets justAdded.
- Team sizes: "solo/tiny/small" is 1-10, "startups with real teams" is 11-50 or 51-200, "big/large" is 201-1000 and 1000+.
- sort is "relevance" unless the user asks for an order: "biggest" is team, "newest" is newest, "oldest" is oldest, "latest added" is added.

Industries and their subindustries:
${industryLines}

Regions: ${v.regions.join("; ")}

Countries: ${v.countries.join("; ")}

Tags: ${v.tags.join("; ")}`;
  return systemPrompt;
}

async function getClient(): Promise<{ client: Anthropic; model: string; direct: boolean } | null> {
  const provider = process.env.AI_SEARCH_PROVIDER;
  if (process.env.ANTHROPIC_API_KEY || provider === "anthropic") {
    return { client: new Anthropic(), model: process.env.AI_SEARCH_MODEL ?? "claude-opus-5-5", direct: true };
  }
  if (!process.env.AI_GATEWAY_API_KEY && provider !== "gateway") return null;
  const token = process.env.AI_GATEWAY_API_KEY || (await getVercelOidcToken().catch(() => null));
  if (!token) return null;
  return {
    client: new Anthropic({ apiKey: null, authToken: token, baseURL: GATEWAY_URL }),
    model: process.env.AI_SEARCH_MODEL ?? "anthropic/claude-opus-5.5",
    direct: false,
  };
}

export class AiSearchError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Snap model output onto the real vocabulary (case-insensitive), dropping anything unknown. */
function snap(values: string[], allowed: string[]) {
  const map = new Map(allowed.map((a) => [a.toLowerCase(), a]));
  return [...new Set(values.map((v) => map.get(v.trim().toLowerCase())).filter((v): v is string => !!v))];
}

function toFilters(r: Interpretation): Partial<Filters> {
  const v = getVocab();
  const year = (y: number | null) => (y && y >= v.minYear - 1 && y <= v.maxYear + 2 ? y : null);
  return {
    q: r.q.trim().slice(0, 80),
    industry: snap(r.industries, v.industries),
    sub: snap(r.subindustries, v.subindustries),
    region: snap(r.regions, v.regions),
    country: snap(r.countries, v.countries),
    tag: snap(r.tags, v.tags),
    status: snap(r.statuses, [...STATUSES]),
    size: snap(r.teamSizes, SIZE_IDS),
    from: year(r.yearFrom),
    to: year(r.yearTo),
    hiring: r.hiring,
    top: r.topCompany,
    remote: r.remote,
    nonprofit: r.nonprofit,
    new: r.justAdded,
    sort: r.sort as SortId,
  };
}

export async function interpretQuery(query: string): Promise<{ filters: Partial<Filters>; summary: string }> {
  const ai = await getClient();
  if (!ai) throw new AiSearchError("AI search isn't configured on this deployment.", 503);

  const request = {
    model: ai.model,
    max_tokens: 4096,
    system: [{ type: "text" as const, text: getSystemPrompt(), cache_control: { type: "ephemeral" as const } }],
    messages: [
      {
        role: "user" as const,
        content: `Today is ${getDataset().updatedAt.slice(0, 10)}. Search: ${query}`,
      },
    ],
    // Thinking is always on for this model; low effort keeps a simple parse fast and cheap.
    output_config: { effort: "low" as const, format: betaZodOutputFormat(Interpretation) },
  };

  let response;
  try {
    response = ai.direct
      ? // On the Claude API, a declined request is retried on a suitable model in the same call.
        await ai.client.beta.messages.parse({ ...request, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
      : await ai.client.beta.messages.parse(request);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) throw new AiSearchError("AI search is busy. Try again in a moment.", 429);
    if (err instanceof Anthropic.BadRequestError) throw new AiSearchError("Couldn't interpret that search.", 422);
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      console.error("[ai-search] credentials rejected", err.status, err.message);
      throw new AiSearchError("AI search isn't enabled on this site yet.", 503);
    }
    if (err instanceof Anthropic.APIError) {
      console.error("[ai-search] upstream error", err.status, err.message);
      throw new AiSearchError("AI search is temporarily unavailable.", 503);
    }
    throw err;
  }

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new AiSearchError("Couldn't interpret that search. Try rephrasing it.", 422);
  }
  const out = response.parsed_output;
  return { filters: toFilters(out), summary: out.summary.slice(0, 120) };
}
