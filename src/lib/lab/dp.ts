export const problems = {
  Fibonacci:
    "F(0) = 0 and F(1) = 1. Add the previous two entries. O(n) time and table space.",
  "Coin change":
    "Use unlimited coins. For each amount, add one to the smallest reachable remainder. ∞ means unreachable. O(amount × denominations) time and O(amount) table space.",
  "Longest common subsequence":
    "Compare prefixes. Matching characters extend the diagonal by one. Otherwise take the larger of the left and upper cells. O(mn) time and table space.",
};
export type Problem = keyof typeof problems;
export function table(kind: Problem, input: string, second: string) {
  const cells: { value: number; reason: string }[] = [];
  const put = (value: number, reason: string) => cells.push({ value, reason });
  if (kind === "Longest common subsequence") {
    if (![input, second].every((s) => /^[a-zA-Z]{1,12}$/.test(s)))
      throw Error("Use 1–12 letters A–Z or a–z per string.");
    const width = second.length + 1;
    for (let i = 0; i <= input.length; i++)
      for (let j = 0; j < width; j++) {
        const k = cells.length;
        if (i === 0 || j === 0)
          put(0, "An empty prefix has no shared letters.");
        else if (input[i - 1] === second[j - 1])
          put(
            cells[k - width - 1]!.value + 1,
            "Match " + input[i - 1] + " · diagonal + 1",
          );
        else
          put(
            Math.max(cells[k - width]!.value, cells[k - 1]!.value),
            "Mismatch · max(above, left)",
          );
      }
    return {
      cells,
      columns: ["∅", ...second],
      rows: ["∅", ...input],
      title: "LCS length",
    };
  }
  const n = Number(input);
  if (!/^\d+$/.test(input) || n > 40)
    throw Error("Use an integer from 0 to 40.");
  if (kind === "Fibonacci") {
    for (let i = 0; i <= n; i++) {
      if (i < 2) put(i, "Base case");
      else {
        const a = cells[i - 2]!.value,
          b = cells[i - 1]!.value;
        put(a + b, a + " + " + b);
      }
    }
  } else {
    const coins = second.trim().split(/[ ,]+/).map(Number);
    if (
      coins.length > 10 ||
      coins.some((x) => !Number.isInteger(x) || x < 1 || x > 40)
    )
      throw Error("Enter 1–10 coins with values 1–40.");
    put(0, "Zero coins make zero.");
    for (let i = 1; i <= n; i++) {
      let best = Infinity,
        reason = "No combination reaches " + i;
      for (const c of coins)
        if (c <= i && 1 + cells[i - c]!.value < best) {
          best = 1 + cells[i - c]!.value;
          reason = "Use " + c + " plus the solution for " + (i - c);
        }
      put(best, reason);
    }
  }
  return {
    cells,
    columns: cells.map((_, i) => String(i)),
    rows: ["Value"],
    title: kind === "Fibonacci" ? "F(" + n + ")" : "Minimum coins",
  };
}
