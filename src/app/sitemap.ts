import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

const SITE = "https://www.refletdessens.com";
const LOCALES = ["fr", "en"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const apparts = await db.appartement.findMany({ select: { slug: true } });

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of LOCALES) {
    entries.push({
      url: `${SITE}/${locale}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    });
    for (const a of apparts) {
      entries.push({
        url: `${SITE}/${locale}/appartement/${a.slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.9,
      });
    }
  }

  return entries;
}
