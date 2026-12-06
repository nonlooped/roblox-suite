import type { APIRoute, GetStaticPaths } from "astro";
import { pngResponse, skillCard } from "../../lib/og";
import { skillCount, skills, type Skill } from "../../data/catalog";

export const getStaticPaths: GetStaticPaths = () =>
  skills.map((skill) => ({ params: { slug: skill.slug }, props: { skill } }));

export const GET: APIRoute = async ({ props }) => {
  const { skill } = props as { skill: Skill };
  return pngResponse(
    await skillCard({ name: skill.name, does: skill.does, number: skill.number, count: skillCount, slug: skill.slug }),
  );
};
