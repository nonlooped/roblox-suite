/*
 * schema.org nodes shared across pages. Each page passes an array of nodes to
 * Base.astro, which emits them as one JSON-LD @graph. Nodes reference each
 * other by @id so search engines see one site, one publisher, one product.
 */
import pkg from "../../package.json";
import { repoUrl, skillCount } from "../data/catalog";

export const siteName = "Roblox Suite";
export const siteUrl = "https://roblox.nonlooped.xyz/";
export const siteDescription = `${skillCount} open-source Roblox Engine skills that keep AI coding agents on current, server-safe Luau, each verified against official Roblox Creator Hub docs.`;

export const ids = {
  website: `${siteUrl}#website`,
  publisher: `${siteUrl}#publisher`,
  software: `${siteUrl}#software`,
};

export const absolute = (path: string) => new URL(path, siteUrl).href;

/** Strip the backtick code markers the copy files use. */
export const plain = (text: string) => text.replace(/`/g, "");

export const publisherNode = () => ({
  "@type": "Person",
  "@id": ids.publisher,
  name: "nonlooped",
  url: "https://github.com/nonlooped",
});

export const websiteNode = () => ({
  "@type": "WebSite",
  "@id": ids.website,
  url: siteUrl,
  name: siteName,
  description: siteDescription,
  inLanguage: "en",
  publisher: { "@id": ids.publisher },
});

export const softwareNode = () => ({
  "@type": "SoftwareApplication",
  "@id": ids.software,
  name: siteName,
  url: siteUrl,
  description: siteDescription,
  applicationCategory: "DeveloperApplication",
  applicationSubCategory: "AI coding agent skills for Roblox",
  operatingSystem: "Windows, macOS, Linux",
  softwareVersion: pkg.version,
  license: "https://opensource.org/licenses/MIT",
  isAccessibleForFree: true,
  installUrl: absolute("/install/"),
  downloadUrl: repoUrl,
  softwareRequirements: "Node.js and a coding agent supported by the skills CLI",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@id": ids.publisher },
  publisher: { "@id": ids.publisher },
  sameAs: [repoUrl],
});

export const webPageNode = (path: string, name: string, description: string, type = "WebPage") => ({
  "@type": type,
  "@id": `${absolute(path)}#webpage`,
  url: absolute(path),
  name,
  description,
  inLanguage: "en",
  isPartOf: { "@id": ids.website },
});

export const breadcrumbNode = (path: string, trail: { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  "@id": `${absolute(path)}#breadcrumb`,
  itemListElement: trail.map((crumb, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: crumb.name,
    item: absolute(crumb.path),
  })),
});
