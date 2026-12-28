import { getCompanies, getDataset, toLite } from "@/lib/data";
import { encodeIndex } from "@/lib/lite";

/**
 * The compact company index the explorer and command menu load once.
 * Written to out/api/companies.json at build time; the .json name makes
 * GitHub Pages serve it as JSON (and gzip it).
 */
export const dynamic = "force-static";

export async function GET() {
  return Response.json(encodeIndex(getCompanies().map(toLite), getDataset().updatedAt));
}
