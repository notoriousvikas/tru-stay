import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://truestay.vercel.app").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/search", "/areas", "/compare", "/pricing", "/about", "/contact", "/terms", "/properties/"],
        disallow: ["/api/", "/admin/", "/owner/", "/renter/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
