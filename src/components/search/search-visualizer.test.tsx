// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchVisualizer } from "./search-visualizer";

function setup(algo: "linear" | "binary" = "linear") {
  const user = userEvent.setup({ delay: null });
  render(<SearchVisualizer initialAlgorithm={algo} />);
  return user;
}
const cells = () => screen.getAllByTestId("cell");
const cellValues = () => cells().map((c) => Number(c.getAttribute("data-value")));
const stateOf = (i: number) => cells()[i]!.getAttribute("data-state");
const step = () => Number(screen.getByTestId("step-counter").textContent);
const comparisons = () => Number(screen.getByTestId("stat-comparisons").textContent);
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

async function useArray(user: ReturnType<typeof setup>, text: string) {
  await user.clear(screen.getByLabelText("Custom array"));
  await user.type(screen.getByLabelText("Custom array"), text);
  await user.click(screen.getByRole("button", { name: "Use these values" }));
}
async function useTarget(user: ReturnType<typeof setup>, text: string) {
  const input = screen.getByLabelText("Target value");
  await user.clear(input);
  if (text) await user.type(input, text);
}
const result = () => screen.getByTestId("result").textContent ?? "";

describe("SearchVisualizer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    (globalThis as { jest?: unknown }).jest = { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) };
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    delete (globalThis as { jest?: unknown }).jest;
  });

  it("starts with a sorted array and a target that is in it", () => {
    setup();
    const v = cellValues();
    expect(v).toEqual([...v].sort((a, b) => a - b));
    expect(screen.getByTestId("target-hint")).toHaveTextContent("in the array");
    expect(screen.getByTestId("result")).toHaveTextContent("not finished");
  });

  describe("linear search", () => {
    it("steps through each element and reports the first match", async () => {
      const user = setup("linear");
      await useArray(user, "7 3 9 3 5");
      await useTarget(user, "3");
      await user.click(screen.getByRole("button", { name: "Step forward" }));
      expect(stateOf(0)).toBe("current");
      expect(screen.getByTestId("stat-index")).toHaveTextContent("0");
      await user.click(screen.getByRole("button", { name: "Step forward" }));
      expect(stateOf(0)).toBe("checked");
      expect(stateOf(1)).toBe("current");
      await user.click(screen.getByRole("button", { name: "Step forward" })); // found event
      expect(stateOf(1)).toBe("found");
      expect(result()).toBe("Found 3 at index 1 after 2 comparisons.");
      expect(comparisons()).toBe(2);
    });

    it("works on an unsorted array without any warning", async () => {
      const user = setup("linear");
      await useArray(user, "9 1 8 2");
      expect(screen.queryByTestId("unsorted-alert")).toBeNull();
      await useTarget(user, "2");
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      expect(result()).toBe("Found 2 at index 3 after 4 comparisons.");
    });

    it("reports not found after checking every element", async () => {
      const user = setup("linear");
      await useArray(user, "4 8 15 16");
      await useTarget(user, "23");
      expect(screen.getByTestId("target-hint")).toHaveTextContent("not in the array");
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      expect(result()).toBe("23 was not found after 4 comparisons.");
      cells().forEach((_, i) => expect(stateOf(i)).toBe("checked"));
    });
  });

  describe("binary search", () => {
    it("shows the window, the markers, and halves it each step", async () => {
      const user = setup("binary");
      await useArray(user, "2 4 6 8 10 12 14 16");
      await useTarget(user, "16");
      await user.click(screen.getByRole("button", { name: "Step forward" })); // range 0..7
      expect(screen.getByTestId("stat-window")).toHaveTextContent("0–7");
      expect(screen.getAllByTestId("marker")[0]).toHaveTextContent("L");
      expect(screen.getAllByTestId("marker")[7]).toHaveTextContent("H");
      await user.click(screen.getByRole("button", { name: "Step forward" })); // compare mid=3 (8 < 16)
      expect(stateOf(3)).toBe("current");
      expect(screen.getAllByTestId("marker")[3]).toHaveTextContent("M");
      await user.click(screen.getByRole("button", { name: "Step forward" })); // range 4..7
      expect(screen.getByTestId("stat-window")).toHaveTextContent("4–7");
      for (let i = 0; i <= 3; i++) expect(stateOf(i)).not.toBe("idle"); // ruled out or checked
      expect(stateOf(0)).toBe("eliminated");
    });

    it("finds the target within the log2 bound and reports comparisons", async () => {
      const user = setup("binary");
      await useArray(user, "1 3 5 7 9 11 13 15");
      await useTarget(user, "13");
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      expect(result()).toMatch(/^Found 13 at index 6 after \d+ comparisons\.$/);
      expect(comparisons()).toBeLessThanOrEqual(4);
      expect(stateOf(6)).toBe("found");
    });

    it("reports not found for a missing value", async () => {
      const user = setup("binary");
      await useArray(user, "1 3 5 7");
      await useTarget(user, "4");
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      expect(result()).toMatch(/^4 was not found after \d+ comparisons\.$/);
    });

    it("rejects an unsorted array with a clear message and a one-click fix", async () => {
      const user = setup("binary");
      await useArray(user, "5 1 9 3");
      const alert = screen.getByTestId("unsorted-alert");
      expect(alert).toHaveTextContent(/entry 2 \(1\) is smaller than entry 1 \(5\)/i);
      expect(screen.getByTestId("status")).toHaveTextContent(/fix the input/i);
      expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Sort the array" }));
      expect(cellValues()).toEqual([1, 3, 5, 9]);
      expect(screen.queryByTestId("unsorted-alert")).toBeNull();
      expect(screen.getByRole("button", { name: "Play" })).toBeEnabled();
    });

    it("switching to linear search removes the sorted-input requirement", async () => {
      const user = setup("binary");
      await useArray(user, "5 1 9 3");
      expect(screen.getByTestId("unsorted-alert")).toBeInTheDocument();
      await user.selectOptions(screen.getByLabelText("Algorithm"), "linear");
      expect(screen.queryByTestId("unsorted-alert")).toBeNull();
      expect(cellValues()).toEqual([5, 1, 9, 3]); // array untouched
    });

    it("does not allow generating an unsorted array to run silently: random preset triggers the warning", async () => {
      const user = setup("binary");
      await user.selectOptions(screen.getByLabelText("Array type"), "random");
      const v = cellValues();
      const sorted = v.every((x, i) => i === 0 || v[i - 1]! <= x);
      expect(screen.queryByTestId("unsorted-alert") === null).toBe(sorted);
    });
  });

  describe("target validation", () => {
    it.each([
      ["", /enter a target/i],
      ["abc", /not a whole number/i],
      ["2.5", /not a whole number/i],
      ["5000", /between -999 and 999/i],
    ])("rejects %j with a message and blocks playback", async (text, message) => {
      const user = setup();
      await useTarget(user, text);
      expect(screen.getByRole("alert")).toHaveTextContent(message);
      expect(screen.getByLabelText("Target value")).toHaveAttribute("aria-invalid", "true");
      expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    });

    it("accepts negatives and recovers after an error", async () => {
      const user = setup();
      await useArray(user, "-8 -3 0 4");
      await useTarget(user, "x");
      expect(screen.getByRole("alert")).toBeInTheDocument();
      await useTarget(user, "-3");
      expect(screen.queryByRole("alert")).toBeNull();
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      expect(result()).toBe("Found -3 at index 1 after 2 comparisons.");
    });

    it("the helper buttons choose a present value and a missing value", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Pick a value in the array" }));
      expect(cellValues()).toContain(Number((screen.getByLabelText("Target value") as HTMLInputElement).value));
      await user.click(screen.getByRole("button", { name: "Pick a missing value" }));
      expect(cellValues()).not.toContain(Number((screen.getByLabelText("Target value") as HTMLInputElement).value));
      expect(screen.getByTestId("target-hint")).toHaveTextContent("not in the array");
    });
  });

  describe("playback", () => {
    it("plays, pauses, resumes, steps backward, restarts", async () => {
      const user = setup();
      await useArray(user, Array.from({ length: 80 }, (_, i) => i).join(" ")); // long enough not to finish mid-test
      await useTarget(user, "79");
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(1500);
      const at = step();
      expect(at).toBeGreaterThan(0);
      await user.click(screen.getByRole("button", { name: "Pause" }));
      advance(5000);
      expect(step()).toBe(at);
      await user.click(screen.getByRole("button", { name: "Resume" }));
      advance(1000);
      expect(step()).toBeGreaterThan(at);
      await user.click(screen.getByRole("button", { name: "Pause" }));
      const p = step();
      await user.click(screen.getByRole("button", { name: "Step backward" }));
      expect(step()).toBe(p - 1);
      await user.click(screen.getByRole("button", { name: "Restart" }));
      expect(step()).toBe(0);
      expect(comparisons()).toBe(0);
      cells().forEach((_, i) => expect(stateOf(i)).toBe("idle"));
    });

    it("plays to completion and offers Replay", async () => {
      const user = setup();
      await user.selectOptions(screen.getByLabelText("Speed"), "128");
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(30_000);
      expect(screen.getByRole("button", { name: "Replay" })).toBeEnabled();
      expect(result()).toMatch(/^Found/);
    });

    it("a higher speed gets further in the same time", async () => {
      const user = setup();
      await useArray(user, Array.from({ length: 100 }, (_, i) => i).join(" "));
      await useTarget(user, "99");
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(1000);
      const slow = step();
      await user.click(screen.getByRole("button", { name: "Restart" }));
      await user.selectOptions(screen.getByLabelText("Speed"), "16");
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(1000);
      expect(step()).toBeGreaterThan(slow * 5);
    });

    it("the scrubber seeks to a step", async () => {
      setup();
      const scrub = screen.getByLabelText(/^step \d+ of/i);
      await act(async () => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        set.call(scrub, "3");
        scrub.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect(step()).toBe(3);
    });
  });

  describe("cancellation of previous runs", () => {
    it.each([
      ["changing the algorithm", async (u: ReturnType<typeof setup>) => u.selectOptions(screen.getByLabelText("Algorithm"), "binary")],
      ["changing the target", async (u: ReturnType<typeof setup>) => useTarget(u, "1")],
      ["submitting a new array", async (u: ReturnType<typeof setup>) => useArray(u, "1 2 3 4")],
      ["generating a new array", async (u: ReturnType<typeof setup>) => u.click(screen.getByRole("button", { name: /new array/i }))],
    ])("%s mid-run stops playback and resets to step 0", async (_label, action) => {
      const user = setup("linear");
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(1200);
      expect(step()).toBeGreaterThan(0);
      await action(user);
      expect(step()).toBe(0);
      advance(10_000);
      expect(step()).toBe(0);
      expect(comparisons()).toBe(0);
      cells().forEach((_, i) => expect(stateOf(i)).toBe("idle"));
    });
  });

  it("explains the algorithm with accurate complexity and pseudocode", async () => {
    const user = setup("linear");
    expect(screen.getByRole("heading", { name: "Linear Search" })).toBeInTheDocument();
    expect(screen.getAllByText("O(n)").length).toBeGreaterThan(0);
    expect(screen.getByText(/Works on any array/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Algorithm"), "binary");
    expect(screen.getByRole("heading", { name: "Binary Search" })).toBeInTheDocument();
    expect(screen.getAllByText("O(log n)")).toHaveLength(2); // average and worst case
    expect(screen.getByText(/Needs a sorted array/)).toBeInTheDocument();
    expect(screen.getByText(/mid = lo \+ \(hi - lo\) \/ 2/)).toBeInTheDocument();
  });
});
