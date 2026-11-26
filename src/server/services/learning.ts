import type { PrismaClient } from "@/generated/prisma/client";
import { CATALOG, isCatalogSlug } from "@/lib/catalog";
import { LIMITS, type PreferencesInput } from "@/lib/schemas";
import { ApiError } from "../api";
import { withUserLock } from "./shared";

const assertSlug = (slug: string) => {
  if (!isCatalogSlug(slug)) throw new ApiError(400, "validation_error", "Unknown lesson or algorithm");
};

// ---- bookmarks ----
export async function listBookmarks(db: PrismaClient, userId: string): Promise<string[]> {
  const rows = await db.bookmark.findMany({ where: { userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: LIMITS.bookmarks });
  return rows.map((r) => r.slug);
}

/** Idempotent: bookmarking twice is not an error. */
export async function addBookmark(db: PrismaClient, userId: string, slug: string): Promise<void> {
  assertSlug(slug);
  await withUserLock(db, userId, async (tx) => {
    if (await tx.bookmark.findUnique({ where: { userId_slug: { userId, slug } }, select: { id: true } })) return;
    if ((await tx.bookmark.count({ where: { userId } })) >= LIMITS.bookmarks) {
      throw new ApiError(409, "limit_reached", `You can keep at most ${LIMITS.bookmarks} bookmarks.`);
    }
    await tx.bookmark.create({ data: { userId, slug } });
  });
}

export async function removeBookmark(db: PrismaClient, userId: string, slug: string): Promise<void> {
  assertSlug(slug);
  await db.bookmark.deleteMany({ where: { userId, slug } });
}

// ---- learning progress ----
export interface ProgressDto {
  completed: Array<{ slug: string; completedAt: string }>;
  completedCount: number;
  total: number;
}

export async function getProgress(db: PrismaClient, userId: string): Promise<ProgressDto> {
  const rows = await db.lessonProgress.findMany({ where: { userId }, orderBy: { completedAt: "desc" } });
  const valid = rows.filter((r) => isCatalogSlug(r.lessonSlug));
  return {
    completed: valid.map((r) => ({ slug: r.lessonSlug, completedAt: r.completedAt.toISOString() })),
    completedCount: valid.length,
    total: CATALOG.length,
  };
}

export async function completeLesson(db: PrismaClient, userId: string, slug: string): Promise<void> {
  assertSlug(slug);
  await db.lessonProgress.upsert({
    where: { userId_lessonSlug: { userId, lessonSlug: slug } },
    create: { userId, lessonSlug: slug },
    update: {},
  });
}

export async function uncompleteLesson(db: PrismaClient, userId: string, slug: string): Promise<void> {
  assertSlug(slug);
  await db.lessonProgress.deleteMany({ where: { userId, lessonSlug: slug } });
}

// ---- preferences ----
export interface PreferencesDto {
  defaultSpeed: number;
  theme: "SYSTEM" | "LIGHT" | "DARK";
}
export const DEFAULT_PREFERENCES: PreferencesDto = { defaultSpeed: 1, theme: "SYSTEM" };

export async function getPreferences(db: PrismaClient, userId: string): Promise<PreferencesDto> {
  const row = await db.userPreference.findUnique({ where: { userId } });
  return row ? { defaultSpeed: row.defaultSpeed, theme: row.theme } : { ...DEFAULT_PREFERENCES };
}

export async function savePreferences(db: PrismaClient, userId: string, input: PreferencesInput): Promise<PreferencesDto> {
  const row = await db.userPreference.upsert({
    where: { userId },
    create: { userId, defaultSpeed: input.defaultSpeed, theme: input.theme },
    update: { defaultSpeed: input.defaultSpeed, theme: input.theme },
  });
  return { defaultSpeed: row.defaultSpeed, theme: row.theme };
}

// ---- account ----
/** Deletes the user; every owned row is removed by ON DELETE CASCADE. */
export async function deleteAccount(db: PrismaClient, userId: string): Promise<void> {
  await db.user.delete({ where: { id: userId } });
}
