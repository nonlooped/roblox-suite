import type { APIRoute, GetStaticPaths } from "astro";
import { skillCard } from "../../lib/og";
import { skills, plural, riskOf, type SkillDetail } from "../../data/catalog";

export const getStaticPaths = (() => skills.map((skill) => ({ params: { slug: skill.slug }, props: { skill } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { skill } = props as { skill: SkillDetail };
  const facts = [
    plural(skill.sources.length, "official source"),
    plural(skill.references.length, "reference file"),
    ...(skill.scripts.length ? [plural(skill.scripts.length, "example script")] : []),
    riskOf(skill.risk).label,
  ];
  const png = await skillCard({
    slug: skill.slug,
    oneLiner: skill.oneLiner,
    group: skill.group?.title ?? "",
    facts,
    critical: skill.risk === "critical",
  });
  return new Response(png as BodyInit, { headers: { "content-type": "image/png" } });
};
