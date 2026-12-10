import { getMarketsView } from "@/lib/markets";

/**
 * The prices as the page prints them, for the page's own quiet refresh. It
 * serves the same cached view the page is rendered from, so however often it
 * is asked, the data vendors are asked once per refresh interval.
 */
export async function GET() {
  return Response.json(await getMarketsView());
}
