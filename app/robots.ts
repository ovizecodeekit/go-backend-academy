import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/settings", "/revision", "/certificate"],
    },
    sitemap: "https://go-backend-academy-three.vercel.app/sitemap.xml",
  };
}
