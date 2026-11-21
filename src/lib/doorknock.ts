import type { YcFounder, YcJob } from "./jobs";
import { batchShort } from "./format";

/*
 * Doorknock (doorknock.justsee.me) scores job posts against the user's CV and
 * drafts outreach. Its "Add a post" page takes a prefilled link:
 *   /jobs/add?url=<job url>&title=<title>&text=<post text>
 * The user reviews it and presses "Add and draft". Doorknock never fetches the
 * link itself, so the whole post travels in `text` (at least 40 characters).
 * If the user isn't signed in, Doorknock's sign-in redirect keeps only `url`.
 */

export const DOORKNOCK_URL = "https://doorknock.justsee.me";

/** Keeps the whole link a comfortable size for any server (well under 16 KB once encoded). */
const TEXT_BUDGET = 5000;

/** Markdown to readable plain text: no emphasis markers, links as "text (url)". */
function plain(md: string) {
  return md
    .replace(/\r\n?/g, "\n")
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/^\s*[*-]\s+/gm, "- ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function doorknockLink(
  job: YcJob,
  company: { name: string; batch: string; oneLiner: string | null },
  extra: { founders: YcFounder[]; website: string | null },
) {
  const title = `${job.title} at ${company.name} (YC ${batchShort(company.batch)})`;
  const facts = [
    job.location && `Location: ${job.location}`,
    (job.type || job.role) && `Type: ${[job.type, job.role].filter(Boolean).join(" · ")}`,
    job.salary && `Salary: ${job.salary}`,
    job.equity && `Equity: ${job.equity}`,
    job.experience && `Experience: ${job.experience}`,
    job.visa && `Visa: ${job.visa}`,
    job.skills.length > 0 && `Skills: ${job.skills.join(", ")}`,
    extra.founders.length > 0 && `Founders: ${extra.founders.map((f) => (f.title ? `${f.name} (${f.title})` : f.name)).join(", ")}`,
    extra.website && `Company website: ${extra.website}`,
    job.postedAgo && `Posted on YC's job board ${job.postedAgo} ago`,
  ].filter((x): x is string => typeof x === "string");

  const head = [`${job.title} at ${company.name} (YC ${company.batch})`, company.oneLiner ?? "", "", ...facts].join("\n").trim();
  const tail = `\n\nFull posting: ${job.url}`;
  let body = plain(job.description);
  const room = TEXT_BUDGET - head.length - tail.length - 2;
  if (body.length > room) body = `${body.slice(0, Math.max(0, room - 1)).trimEnd()}…`;
  const text = `${head}${body ? `\n\n${body}` : ""}${tail}`;

  return `${DOORKNOCK_URL}/jobs/add?${new URLSearchParams({ url: job.url, title, text })}`;
}
