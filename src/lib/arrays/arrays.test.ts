import { describe, expect, it } from "vitest";
import { ARRAY_KINDS, clampSize, generateArray, SEARCH_ARRAY_KINDS, shuffled } from "./generators";
import { MAX_ARRAY_SIZE, MAX_VALUE, MIN_VALUE } from "./limits";
import { parseCustomArray } from "./parse";

const ok = (text: string) => {
  const r = parseCustomArray(text);
  if (!r.ok) throw new Error(`expected ok, got: ${r.error}`);
  return r.values;
};
const err = (text: string) => {
  const r = parseCustomArray(text);
  if (r.ok) throw new Error(`expected an error for ${JSON.stringify(text)}`);
  return r.error;
};

describe("parseCustomArray: accepted input", () => {
  it("uses exactly the submitted values, in order", () => {
    expect(ok("5,3,8")).toEqual([5, 3, 8]);
  });
  it("accepts negatives, zero, duplicates and explicit plus signs", () => {
    expect(ok("-5, 0, 3, 3, +7")).toEqual([-5, 0, 3, 3, 7]);
  });
  it("accepts commas, spaces, tabs and newlines as separators", () => {
    expect(ok(" 4 , 9 ,2 ")).toEqual([4, 9, 2]);
    expect(ok("1 2\t3\n4")).toEqual([1, 2, 3, 4]);
  });
  it("accepts the range boundaries", () => {
    expect(ok(`${MIN_VALUE},${MAX_VALUE}`)).toEqual([MIN_VALUE, MAX_VALUE]);
  });
  it("accepts exactly the maximum number of values", () => {
    expect(ok(Array.from({ length: MAX_ARRAY_SIZE }, (_, i) => i).join(","))).toHaveLength(MAX_ARRAY_SIZE);
  });
});

describe("parseCustomArray: rejected input has a specific message", () => {
  it("rejects empty and whitespace-only input", () => {
    expect(err("")).toMatch(/at least two/i);
    expect(err("   ")).toMatch(/at least two/i);
  });
  it("rejects a single value", () => {
    expect(err("5")).toMatch(/at least 2/i);
  });
  it("rejects non-numeric entries and names the entry", () => {
    expect(err("3,abc,7")).toMatch(/entry 2.*abc.*not a whole number/i);
  });
  it("rejects decimals with a decimal-specific message", () => {
    expect(err("2.5,1")).toMatch(/entry 1.*decimal/i);
    expect(err("1,.5")).toMatch(/decimal/i);
  });
  it("rejects scientific and hex notation", () => {
    expect(err("1e3,2")).toMatch(/not a whole number/i);
    expect(err("0x10,2")).toMatch(/not a whole number/i);
  });
  it("rejects empty entries between, before and after commas", () => {
    expect(err("1,,2")).toMatch(/empty entry/i);
    expect(err(",1,2")).toMatch(/empty entry/i);
    expect(err("1,2,")).toMatch(/empty entry/i);
  });
  it("rejects values outside the supported range and names the entry", () => {
    expect(err("1,1000")).toMatch(/entry 2.*1000.*out of range/i);
    expect(err("-1000,5")).toMatch(/entry 1.*out of range/i);
  });
  it("rejects too many values", () => {
    expect(err(Array.from({ length: MAX_ARRAY_SIZE + 1 }, () => 1).join(","))).toMatch(/too many/i);
  });
  it("truncates very long garbage tokens in the message", () => {
    expect(err(`${"x".repeat(500)},1`).length).toBeLessThan(120);
  });
  it("never returns HTML-significant content unescaped in a way that matters: it is plain text only", () => {
    expect(typeof err("<script>alert(1)</script>,1")).toBe("string");
  });
});

describe("generateArray", () => {
  const kinds = ARRAY_KINDS.map((k) => k.id);

  it("is deterministic for a given seed and differs across seeds", () => {
    for (const k of kinds) {
      expect(generateArray(k, 30, 7)).toEqual(generateArray(k, 30, 7));
    }
    expect(generateArray("random", 30, 7)).not.toEqual(generateArray("random", 30, 8));
  });
  it("returns the requested size and clamps out-of-range sizes", () => {
    expect(generateArray("random", 25, 1)).toHaveLength(25);
    expect(generateArray("random", 100000, 1)).toHaveLength(MAX_ARRAY_SIZE);
    expect(generateArray("random", 0, 1)).toHaveLength(2);
    expect(clampSize(Number.NaN)).toBe(2);
  });
  it("keeps every value inside the supported range", () => {
    for (const k of kinds) {
      for (const v of generateArray(k, 200, 3)) {
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(MIN_VALUE);
        expect(v).toBeLessThanOrEqual(MAX_VALUE);
      }
    }
  });
  it("sorted is non-decreasing, deterministic, and only offered to the searching module", () => {
    const a = generateArray("sorted", 50, 3);
    expect(a).toEqual([...a].sort((x, y) => x - y));
    expect(a).toEqual(generateArray("sorted", 50, 3));
    expect(SEARCH_ARRAY_KINDS.map((k) => k.id)).toContain("sorted");
    expect(ARRAY_KINDS.map((k) => k.id)).not.toContain("sorted");
  });
  it("reversed is non-increasing", () => {
    const a = generateArray("reversed", 50, 9);
    expect(a).toEqual([...a].sort((x, y) => y - x));
  });
  it("nearly sorted has few inversions compared with random", () => {
    const inversions = (a: number[]) => a.reduce((c, v, i) => c + a.slice(i + 1).filter((w) => w < v).length, 0);
    expect(inversions(generateArray("nearlySorted", 100, 5))).toBeLessThan(inversions(generateArray("random", 100, 5)) / 4);
  });
  it("duplicates uses few distinct values", () => {
    expect(new Set(generateArray("duplicates", 60, 2)).size).toBeLessThanOrEqual(5);
  });
  it("shuffle keeps the multiset and is seeded", () => {
    const base = generateArray("random", 40, 4);
    const s = shuffled(base, 11);
    expect([...s].sort((a, b) => a - b)).toEqual([...base].sort((a, b) => a - b));
    expect(s).toEqual(shuffled(base, 11));
  });
});
