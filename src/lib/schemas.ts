import { z } from "zod";
import { MAX_ARRAY_SIZE, MAX_VALUE, MIN_ARRAY_SIZE, MIN_VALUE } from "./arrays/limits";
import { SPEEDS } from "./engine/player";
import { ALGORITHM_IDS } from "./engine/registry";
import { isCatalogSlug } from "./catalog";

/** Request/response validation shared by the API and the UI. The database CHECKs mirror these limits. */

const name = z
  .string()
  .transform((s) => s.trim())
  .pipe(z.string().min(1, "Name is required").max(80, "Name must be 80 characters or fewer"));

export const valuesSchema = z
  .array(z.number().int("Values must be whole numbers").min(MIN_VALUE).max(MAX_VALUE))
  .min(MIN_ARRAY_SIZE, `At least ${MIN_ARRAY_SIZE} values`)
  .max(MAX_ARRAY_SIZE, `At most ${MAX_ARRAY_SIZE} values`);

export const createArraySchema = z.object({ name, values: valuesSchema }).strict();
export type CreateArrayInput = z.infer<typeof createArraySchema>;

const speed = z.number().refine((n) => (SPEEDS as readonly number[]).includes(n), "Unsupported speed");
const algorithmId = z.enum(ALGORITHM_IDS as [string, ...string[]]);
const arrayKind = z.enum(["random", "nearlySorted", "reversed", "duplicates", "sorted"]);
const optionalValues = valuesSchema.optional();

export const sortConfigSchema = z.object({ algorithm: algorithmId, speed, arrayKind, values: optionalValues }).strict();
export const compareConfigSchema = z
  .object({
    algorithms: z
      .array(algorithmId)
      .min(2)
      .max(4)
      .refine((a) => new Set(a).size === a.length, "Algorithms must be unique"),
    speed,
    values: optionalValues,
  })
  .strict();
export const searchConfigSchema = z
  .object({
    algorithm: z.enum(["linear", "binary"]),
    speed,
    target: z.number().int().min(MIN_VALUE).max(MAX_VALUE),
    values: optionalValues,
  })
  .strict();

export const MODULES = ["SORT", "COMPARE", "SEARCH"] as const;
export type ConfigModuleName = (typeof MODULES)[number];

export const createConfigSchema = z.discriminatedUnion("module", [
  z.object({ name, module: z.literal("SORT"), config: sortConfigSchema }).strict(),
  z.object({ name, module: z.literal("COMPARE"), config: compareConfigSchema }).strict(),
  z.object({ name, module: z.literal("SEARCH"), config: searchConfigSchema }).strict(),
]);
export type CreateConfigInput = z.infer<typeof createConfigSchema>;

export const slugSchema = z.string().refine(isCatalogSlug, "Unknown lesson or algorithm");
export const bookmarkBodySchema = z.object({ slug: slugSchema }).strict();

export const preferencesSchema = z
  .object({
    defaultSpeed: speed,
    theme: z.enum(["SYSTEM", "LIGHT", "DARK"]),
  })
  .strict();
export type PreferencesInput = z.infer<typeof preferencesSchema>;

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).max(64).optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  password: z.string().min(10, "Use at least 10 characters").max(128, "Use at most 128 characters"),
});
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(128),
});

/** Per-user caps so one account cannot grow without bound. */
export const LIMITS = { arrays: 50, configs: 50, bookmarks: 200 } as const;
