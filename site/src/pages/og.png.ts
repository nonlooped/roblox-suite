import type { APIRoute } from "astro";
import { homeCard, pngResponse } from "../lib/og";
import { skillCount } from "../data/catalog";
import { site } from "../data/copy";

export const GET: APIRoute = async () =>
  pngResponse(await homeCard({ count: skillCount, installs: site.installs }));
