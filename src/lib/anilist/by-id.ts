import { notFound } from "next/navigation";
import { AniListError } from "@/lib/anilist/client";

const MAX_GRAPHQL_INT = 2_147_483_647;

/** An id from the address: digits only and a GraphQL Int, otherwise the 404 page. */
export function idFromParam(raw: string): number {
  const id = /^[1-9]\d{0,9}$/.test(raw) ? Number(raw) : NaN;
  if (!(id <= MAX_GRAPHQL_INT)) notFound();
  return id;
}

/** AniList's own 404 for an id becomes the app's 404 page; every other error goes on to error.tsx. */
export function notFoundOn404(error: unknown): never {
  if (error instanceof AniListError && error.status === 404) notFound();
  throw error;
}
