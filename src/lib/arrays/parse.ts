import { z } from "zod";
import { MAX_ARRAY_SIZE, MAX_VALUE, MIN_ARRAY_SIZE, MIN_VALUE } from "./limits";

export type ParseResult = { ok: true; values: number[] } | { ok: false; error: string };

const valueSchema = z.number().int().min(MIN_VALUE).max(MAX_VALUE);
const lengthSchema = z.array(valueSchema).min(MIN_ARRAY_SIZE).max(MAX_ARRAY_SIZE);

const INTEGER = /^[+-]?\d+$/;

/**
 * Parses user input such as "5, -3, 8 12" into integers.
 * Separators are commas and/or whitespace. Everything else is rejected with a message that
 * says what is wrong and where, so the form can show it next to the field.
 */
export function parseCustomArray(text: string): ParseResult {
  const trimmed = text.trim();
  if (trimmed === "") return { ok: false, error: "Enter at least two whole numbers, separated by commas." };

  if (/,\s*,/.test(trimmed) || trimmed.startsWith(",") || trimmed.endsWith(",")) {
    return { ok: false, error: "There is an empty entry between commas. Remove the extra comma." };
  }

  const tokens = trimmed.split(/[\s,]+/).filter((t) => t.length > 0);
  const numbers: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] as string;
    if (!INTEGER.test(token)) {
      const shown = token.length > 20 ? `${token.slice(0, 20)}…` : token;
      const looksDecimal = /^[+-]?\d*\.\d+$/.test(token);
      return {
        ok: false,
        error: looksDecimal
          ? `Entry ${i + 1} ("${shown}") is a decimal. Only whole numbers are supported.`
          : `Entry ${i + 1} ("${shown}") is not a whole number.`,
      };
    }
    numbers.push(Number(token));
  }

  const result = lengthSchema.safeParse(numbers);
  if (result.success) return { ok: true, values: result.data };

  const tooFew = numbers.length < MIN_ARRAY_SIZE;
  if (tooFew) return { ok: false, error: `Enter at least ${MIN_ARRAY_SIZE} numbers.` };
  if (numbers.length > MAX_ARRAY_SIZE) {
    return { ok: false, error: `Too many numbers (${numbers.length}). The maximum is ${MAX_ARRAY_SIZE}.` };
  }
  const badIndex = numbers.findIndex((n) => n < MIN_VALUE || n > MAX_VALUE);
  return {
    ok: false,
    error: `Entry ${badIndex + 1} (${numbers[badIndex]}) is out of range. Use values from ${MIN_VALUE} to ${MAX_VALUE}.`,
  };
}

export function formatArray(values: readonly number[]): string {
  return values.join(", ");
}
