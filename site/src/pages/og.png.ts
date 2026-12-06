import type { APIRoute } from "astro";
import { siteCard } from "../lib/og";
import { site, traction } from "../config/site";
import { totals, plural } from "../data/catalog";
import { home } from "../data/copy";

export const GET: APIRoute = async () => {
  const png = await siteCard({
    headline: home.hero.headline,
    before: home.hero.specimen.before,
    after: home.hero.specimen.after,
    command: site.installCommand,
    facts: [plural(totals.skills, "skill"), `${traction.installs.display} installs`],
  });
  return new Response(png as BodyInit, { headers: { "content-type": "image/png" } });
};
