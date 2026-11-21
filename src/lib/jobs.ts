import "server-only";
import { cacheLife, cacheTag } from "next/cache";

/*
 * Open roles for one company, read from its public YC job board
 * (ycombinator.com/companies/<slug>/jobs). The pages embed their data as JSON
 * in a data-page attribute. Results are cached for a few hours; a failed fetch
 * throws inside the cached function, so failures are retried, not cached.
 */

const YC = "https://www.ycombinator.com";
const MAX_ROLES = 8;

export interface YcJob {
  id: number;
  title: string;
  url: string;
  location: string | null;
  type: string | null;
  role: string | null;
  salary: string | null;
  equity: string | null;
  experience: string | null;
  visa: string | null;
  skills: string[];
  /** "8 months", as YC shows it. */
  postedAgo: string | null;
  activeAgo: string | null;
  /** Markdown, as the company wrote it. Empty when the posting page couldn't be read. */
  description: string;
}

export interface YcFounder {
  name: string;
  title: string | null;
  linkedin: string | null;
}

export interface YcJobs {
  jobs: YcJob[];
  /** How many roles the board lists; `jobs` holds at most MAX_ROLES. */
  total: number;
  founders: YcFounder[];
  website: string | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- YC's page data is untyped JSON */
function decode(s: string) {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

async function pageProps(path: string): Promise<any> {
  const res = await fetch(`${YC}${path}`, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; batchwise)" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`YC ${path}: HTTP ${res.status}`);
  const attr = /data-page="([^"]+)"/.exec(await res.text());
  if (!attr) throw new Error(`YC ${path}: no page data`);
  return JSON.parse(decode(attr[1])).props ?? {};
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

function toJob(j: any, description: string): YcJob {
  return {
    id: Number(j.id),
    title: str(j.title) ?? "Open role",
    url: `${YC}${j.url}`,
    location: str(j.location),
    type: str(j.type),
    role: [str(j.prettyRole), str(j.roleSpecificType)].filter(Boolean).join(" · ") || null,
    salary: str(j.salaryRange),
    equity: str(j.equityRange),
    experience: str(j.minExperience),
    visa: str(j.visa),
    skills: Array.isArray(j.skills) ? j.skills.filter((s: unknown) => typeof s === "string") : [],
    postedAgo: str(j.createdAt),
    activeAgo: str(j.lastActive),
    description,
  };
}

async function fetchJobs(slug: string): Promise<YcJobs> {
  "use cache";
  cacheLife("hours");
  cacheTag(`jobs:${slug}`);

  const props = await pageProps(`/companies/${encodeURIComponent(slug)}/jobs`);
  const postings: any[] = Array.isArray(props.jobPostings) ? props.jobPostings : [];
  const shown = postings.slice(0, MAX_ROLES);
  // One request per role for the full description; a role whose page fails keeps its summary.
  const descriptions = await Promise.all(
    shown.map(async (j) => {
      try {
        const p = await pageProps(String(j.url));
        return str(p.job?.description) ?? "";
      } catch {
        return "";
      }
    }),
  );
  const founders: any[] = Array.isArray(props.company?.founders) ? props.company.founders : [];
  return {
    jobs: shown.map((j, i) => toJob(j, descriptions[i])),
    total: postings.length,
    founders: founders
      .map((f) => ({ name: str(f.full_name) ?? "", title: str(f.title), linkedin: str(f.linkedin_url) }))
      .filter((f) => f.name),
    website: str(props.company?.website),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Null when YC's board can't be read right now; the page then links to it instead. */
export async function getCompanyJobs(slug: string): Promise<YcJobs | null> {
  try {
    return await fetchJobs(slug);
  } catch (err) {
    console.warn("[jobs] unavailable", slug, err instanceof Error ? err.message : err);
    return null;
  }
}
