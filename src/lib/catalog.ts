import {names,idOf} from "./lab/lessons";
import { ALGORITHMS } from "./engine/registry";
import { SEARCH_ALGORITHMS } from "./search/registry";

/**
 * Everything a user can bookmark or mark as a completed lesson. Slugs are `<module>:<id>` and are
 * the only values the API accepts, so stored data can never point at something that does not exist.
 */
export interface CatalogEntry {
  slug: string;
  title: string;
  module: "sort" | "search" | "learn";
  href: string;
}

export const CATALOG: readonly CatalogEntry[] = [
  ...names.map(title=>({title,slug:"learn:"+idOf(title),module:"learn" as const,href:"/learn?lesson="+idOf(title)})),
  ...ALGORITHMS.map((a) => ({ slug: `sort:${a.id}`, title: a.name, module: "sort" as const, href: `/sort?algo=${a.id}` })),
  ...SEARCH_ALGORITHMS.map((a) => ({ slug: `search:${a.id}`, title: a.name, module: "search" as const, href: `/search?algo=${a.id}` })),
];

const bySlug = new Map(CATALOG.map((c) => [c.slug, c]));

export function isCatalogSlug(slug: string): boolean {
  return bySlug.has(slug);
}
export function catalogEntry(slug: string): CatalogEntry | undefined {
  return bySlug.get(slug);
}
