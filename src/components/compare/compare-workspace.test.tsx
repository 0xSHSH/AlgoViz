// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runAlgorithm } from "@/lib/engine/registry";
import { CompareWorkspace } from "./compare-workspace";

function setup() {
  const user = userEvent.setup({ delay: null });
  render(<CompareWorkspace />);
  return user;
}
const lane = (id: string) => screen.getByTestId(`lane-${id}`);
const laneValues = (id: string) => within(lane(id)).getAllByTestId("bar").map((b) => Number(b.getAttribute("data-value")));
const laneState = (id: string) => screen.getByTestId(`lane-${id}-state`).textContent;
const sharedStep = () => Number(screen.getByTestId("shared-step").textContent);
const num = (testid: string) => Number(screen.getByTestId(testid).textContent);
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const asc = (a: number[]) => [...a].sort((x, y) => x - y);

async function useArray(user: ReturnType<typeof setup>, text: string) {
  await user.type(screen.getByLabelText("Custom array"), text);
  await user.click(screen.getByRole("button", { name: "Use these values" }));
}
const checkbox = (name: string) => screen.getByRole("checkbox", { name });

describe("CompareWorkspace", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    (globalThis as { jest?: unknown }).jest = { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) };
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    delete (globalThis as { jest?: unknown }).jest;
  });

  it("starts with two algorithms that show the exact same initial array", () => {
    setup();
    expect(screen.getAllByTestId(/^lane-[a-z]+$/)).toHaveLength(2);
    expect(laneValues("bubble")).toEqual(laneValues("merge"));
    expect(screen.getByTestId("pick-hint")).toHaveTextContent("Selected 2 of 4");
  });

  describe("algorithm selection", () => {
    it("lets you add algorithms up to four, then disables the rest", async () => {
      const user = setup();
      await user.click(checkbox("Quick Sort"));
      await user.click(checkbox("Heap Sort"));
      expect(screen.getAllByTestId(/^lane-[a-z]+$/)).toHaveLength(4);
      expect(checkbox("Radix Sort (LSD)")).toBeDisabled();
      expect(screen.getByTestId("pick-hint")).toHaveTextContent("Selected 4 of 4");
    });

    it("does not allow fewer than two: the last two checked boxes are disabled", () => {
      setup();
      expect(checkbox("Bubble Sort")).toBeDisabled();
      expect(checkbox("Merge Sort")).toBeDisabled();
      expect(checkbox("Quick Sort")).toBeEnabled();
    });

    it("removing one of three algorithms removes its lane", async () => {
      const user = setup();
      await user.click(checkbox("Quick Sort"));
      expect(screen.getByTestId("lane-quick")).toBeInTheDocument();
      await user.click(checkbox("Quick Sort"));
      expect(screen.queryByTestId("lane-quick")).toBeNull();
    });

    it("every lane, including newly added ones, uses the same array", async () => {
      const user = setup();
      await user.click(checkbox("Shell Sort"));
      await user.click(checkbox("Counting Sort"));
      const reference = laneValues("bubble");
      for (const id of ["merge", "shell", "counting"]) expect(laneValues(id)).toEqual(reference);
    });
  });

  describe("input", () => {
    it("uses exactly the submitted values in every lane and sorts them all", async () => {
      const user = setup();
      await useArray(user, "9 -2 7 7 0 4");
      expect(laneValues("bubble")).toEqual([9, -2, 7, 7, 0, 4]);
      expect(laneValues("merge")).toEqual([9, -2, 7, 7, 0, 4]);
      await user.click(screen.getByRole("button", { name: "Skip all to end" }));
      expect(laneValues("bubble")).toEqual([-2, 0, 4, 7, 7, 9]);
      expect(laneValues("merge")).toEqual([-2, 0, 4, 7, 7, 9]);
    });

    it("rejects invalid input with a message and leaves every lane unchanged", async () => {
      const user = setup();
      const before = laneValues("bubble");
      await useArray(user, "3, abc");
      expect(screen.getByRole("alert")).toHaveTextContent(/entry 2/i);
      expect(laneValues("bubble")).toEqual(before);
      expect(laneValues("merge")).toEqual(before);
    });

    it("generating a new array resets every lane to the same new array", async () => {
      const user = setup();
      const before = laneValues("bubble");
      await user.click(screen.getByRole("button", { name: /new array/i }));
      const after = laneValues("bubble");
      expect(after).not.toEqual(before);
      expect(laneValues("merge")).toEqual(after);
    });
  });

  describe("coordinated playback", () => {
    it("plays all lanes together, pauses all, and resumes from the same shared step", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Play all" }));
      advance(2000);
      const atPause = sharedStep();
      expect(atPause).toBeGreaterThan(0);
      expect(num("lane-bubble-comparisons")).toBeGreaterThan(0);
      expect(num("lane-merge-comparisons")).toBeGreaterThan(0);
      await user.click(screen.getByRole("button", { name: "Pause all" }));
      advance(5000);
      expect(sharedStep()).toBe(atPause);
      await user.click(screen.getByRole("button", { name: "Resume all" }));
      advance(2000);
      expect(sharedStep()).toBeGreaterThan(atPause);
    });

    it("steps every lane forward and backward together, with boundary buttons disabled", async () => {
      const user = setup();
      expect(screen.getByRole("button", { name: "Step all backward" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Step all forward" }));
      await user.click(screen.getByRole("button", { name: "Step all forward" }));
      expect(sharedStep()).toBe(2);
      expect(screen.getByTestId("lane-bubble-step")).toHaveTextContent("2/");
      expect(screen.getByTestId("lane-merge-step")).toHaveTextContent("2/");
      await user.click(screen.getByRole("button", { name: "Step all backward" }));
      expect(sharedStep()).toBe(1);
      expect(screen.getByTestId("lane-bubble-step")).toHaveTextContent("1/");
    });

    it("restart rewinds every lane to the identical initial array", async () => {
      const user = setup();
      const initial = laneValues("bubble");
      await user.click(screen.getByRole("button", { name: "Play all" }));
      advance(3000);
      await user.click(screen.getByRole("button", { name: "Restart all" }));
      expect(sharedStep()).toBe(0);
      expect(laneValues("bubble")).toEqual(initial);
      expect(laneValues("merge")).toEqual(initial);
      advance(5000);
      expect(sharedStep()).toBe(0);
    });

    it("a lane with fewer steps finishes early while the other keeps running", async () => {
      const user = setup();
      await useArray(user, "1 2 3 4 5 6 7 8"); // already sorted: bubble stops after one pass
      const bubbleSteps = runAlgorithm("bubble", [1, 2, 3, 4, 5, 6, 7, 8]).length;
      const mergeSteps = runAlgorithm("merge", [1, 2, 3, 4, 5, 6, 7, 8]).length;
      expect(bubbleSteps).not.toBe(mergeSteps);
      const [shortId, longId, shortSteps] = bubbleSteps < mergeSteps ? ["bubble", "merge", bubbleSteps] : ["merge", "bubble", mergeSteps];

      const scrub = screen.getByLabelText(/^step \d+ of/i);
      await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        setter.call(scrub, String((shortSteps as number) + 2));
        scrub.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect(laneState(shortId as string)).toBe("Finished");
      expect(laneState(longId as string)).toBe("Running");
      expect(screen.getByTestId("shared-status")).toHaveTextContent("1 of 2 algorithms finished");
      // the finished lane is parked at its own end, not past it
      expect(screen.getByTestId(`lane-${shortId}-step`)).toHaveTextContent(`${shortSteps}/${shortSteps}`);
    });

    it("plays to completion: every lane finishes sorted and the button offers Replay", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Skip all to end" }));
      expect(laneState("bubble")).toBe("Finished");
      expect(laneState("merge")).toBe("Finished");
      expect(asc(laneValues("bubble"))).toEqual(laneValues("bubble"));
      expect(screen.getByRole("button", { name: "Replay all" })).toBeEnabled();
    });

    it("a higher speed gets further in the same time", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Play all" }));
      advance(1000);
      const slow = sharedStep();
      await user.click(screen.getByRole("button", { name: "Restart all" }));
      await user.selectOptions(screen.getByLabelText("Speed"), "32");
      await user.click(screen.getByRole("button", { name: "Play all" }));
      advance(1000);
      expect(sharedStep()).toBeGreaterThan(slow * 5);
    });
  });

  describe("cancellation of previous runs", () => {
    it("changing the selection mid-run stops playback and restarts all lanes at step 0", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Play all" }));
      advance(2000);
      expect(sharedStep()).toBeGreaterThan(0);
      await user.click(checkbox("Quick Sort"));
      expect(sharedStep()).toBe(0);
      advance(10_000);
      expect(sharedStep()).toBe(0);
      expect(screen.getByRole("button", { name: "Play all" })).toBeInTheDocument();
      expect(within(lane("quick")).getAllByTestId("bar").every((b) => b.getAttribute("data-state") === "idle")).toBe(true);
    });

    it("a new custom array mid-run cancels the run for every lane", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Play all" }));
      advance(1500);
      await useArray(user, "3 2 1");
      expect(sharedStep()).toBe(0);
      advance(10_000);
      expect(sharedStep()).toBe(0);
      expect(laneValues("merge")).toEqual([3, 2, 1]);
    });
  });

  describe("results and measurements", () => {
    it("shows exact operation totals that match known formulas", async () => {
      const user = setup();
      await user.click(checkbox("Selection Sort"));
      await useArray(user, "6 5 4 3 2 1");
      expect(num("result-selection-comparisons")).toBe((6 * 5) / 2); // n(n-1)/2, regardless of input
      expect(num("result-selection-swaps")).toBeLessThanOrEqual(5); // at most n-1
      expect(num("result-selection-writes")).toBe(0);
      expect(num("result-merge-swaps")).toBe(0);
      expect(num("result-merge-writes")).toBeGreaterThan(0);
    });

    it("sorted input: bubble sort makes n-1 comparisons (its best case)", async () => {
      const user = setup();
      await useArray(user, "1 2 3 4 5 6 7");
      expect(num("result-bubble-comparisons")).toBe(6);
    });

    it("totals equal the live counters once every lane has finished", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Skip all to end" }));
      for (const id of ["bubble", "merge"]) {
        for (const k of ["comparisons", "swaps", "writes", "reads"]) {
          expect(num(`lane-${id}-${k}`)).toBe(num(`result-${id}-${k}`));
        }
      }
    });

    it("non-comparison sorts report zero comparisons", async () => {
      const user = setup();
      await user.click(checkbox("Counting Sort"));
      expect(num("result-counting-comparisons")).toBe(0);
      expect(num("result-counting-reads")).toBeGreaterThan(0);
    });

    it("engine time appears after measuring, without playing anything", () => {
      setup();
      expect(screen.getByTestId("result-bubble-time")).toHaveTextContent("Measuring…");
      advance(50);
      expect(screen.getByTestId("result-bubble-time").textContent).toMatch(/^\d+(\.\d+)? ms$/);
      expect(screen.getByTestId("result-merge-time").textContent).toMatch(/ms$/);
      expect(sharedStep()).toBe(0);
    });

    it("engine time is separate from animation time: stepping and pausing do not change it", async () => {
      const user = setup();
      advance(50);
      const t1 = screen.getByTestId("result-bubble-time").textContent;
      await user.click(screen.getByRole("button", { name: "Play all" }));
      advance(2000);
      await user.click(screen.getByRole("button", { name: "Pause all" }));
      expect(screen.getByTestId("result-bubble-time").textContent).toBe(t1);
      const anim = screen.getByTestId("animation-time").textContent;
      expect(anim).not.toBe("0.00 s");
      advance(5000);
      await user.click(screen.getByRole("button", { name: "Step all forward" }));
      expect(screen.getByTestId("animation-time").textContent).toBe(anim); // not counted while paused or stepping
    });

    it("explains animation versus algorithm time and theory versus measurement", () => {
      setup();
      const notes = screen.getByTestId("notes");
      expect(notes).toHaveTextContent(/animation time is not algorithm time/i);
      expect(notes).toHaveTextContent(/not a rigorous benchmark/i);
      expect(notes).toHaveTextContent(/theory describes growth/i);
    });

    it("shows complexity from the registry beside the observed operation counts", () => {
      setup();
      const table = screen.getByTestId("theory-table");
      expect(within(table).getAllByText("O(n²)").length).toBeGreaterThan(0); // bubble average/worst
      expect(within(table).getAllByText("O(n log n)").length).toBeGreaterThan(0); // merge
      expect(Number(screen.getByTestId("ops-bubble").textContent)).toBeGreaterThan(0);
    });
  });
});
