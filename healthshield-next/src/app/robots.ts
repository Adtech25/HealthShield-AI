import type { MetadataRoute } from "next";

const SITE_URL = "https://health-shield-ai-theta.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/enterprise"],
        disallow: ["/admin", "/api/"]
      }
    ],
    sitemap: `${SITE_URL}/sitemap.xml`
  };
}
