import type { MetadataRoute } from "next";
import { site } from "@/content/site";

/** Only the pages that exist. Section fronts and stories join as they are built. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, changeFrequency: "hourly", priority: 1 },
    { url: `${site.url}/credits`, changeFrequency: "monthly", priority: 0.1 },
  ];
}
