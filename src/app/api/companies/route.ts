import { getCompanies, getDataset, toLite } from "@/lib/data";
import { encodeIndex } from "@/lib/lite";

/**
 * The compact company index the explorer and command menu load once.
 * It reads only the static snapshot, so it is prerendered at build time and
 * served as a static file.
 */
export async function GET() {
  const index = encodeIndex(getCompanies().map(toLite), getDataset().updatedAt);
  return Response.json(index, {
    headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
  });
}
