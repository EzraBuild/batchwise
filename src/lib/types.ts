export type Season = "Winter" | "Spring" | "Summer" | "Fall";
export type Status = "Active" | "Acquired" | "Public" | "Inactive";
export type Stage = "Early" | "Growth";

/** Full company record, as written by scripts/sync-data.mjs. Server-side only. */
export interface Company {
  id: number;
  slug: string;
  name: string;
  formerNames: string[];
  logo: string | null;
  website: string | null;
  oneLiner: string;
  description: string;
  teamSize: number | null;
  industry: string;
  subindustry: string | null;
  tags: string[];
  batch: string;
  season: Season | null;
  year: number | null;
  /** year * 10 + season index — sorts batches chronologically. */
  batchOrder: number;
  status: Status;
  stage: Stage;
  partner: string | null;
  locations: string[];
  city: string | null;
  country: string | null;
  region: string | null;
  remote: "Fully remote" | "Partly remote" | null;
  hiring: boolean;
  topCompany: boolean;
  nonprofit: boolean;
  launchedAt: number | null;
  demoDayVideo: boolean;
  appVideo: boolean;
}

export interface Dataset {
  updatedAt: string;
  source: string;
  companies: Company[];
}

/** The slice of a company the browser needs for search, filters and lists. */
export type CompanyLite = Pick<
  Company,
  | "slug"
  | "name"
  | "logo"
  | "oneLiner"
  | "batch"
  | "year"
  | "season"
  | "batchOrder"
  | "status"
  | "stage"
  | "industry"
  | "subindustry"
  | "tags"
  | "country"
  | "city"
  | "region"
  | "teamSize"
  | "hiring"
  | "topCompany"
  | "nonprofit"
  | "remote"
  | "partner"
  | "formerNames"
  | "launchedAt"
> & {
  /** Listed in the YC directory within NEW_WINDOW_DAYS of the data sync. */
  isNew: boolean;
};
