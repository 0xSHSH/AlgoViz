// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SortVisualizer } from "./sort-visualizer";

function setup(algo: Parameters<typeof SortVisualizer>[0]["initialAlgorithm"] = "bubble") {
  const user = userEvent.setup({ delay: null });
  render(<SortVisualizer initialAlgorithm={algo} />);
  return user;
}
const barValues = () => screen.getAllByTestId("bar").map((b) => Number(b.getAttribute("data-value")));
const stepCounter = () => Number(screen.getByTestId("step-counter").textContent);
const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const sortedAsc = (a: number[]) => [...a].sort((x, y) => x - y);

describe("SortVisualizer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Testing Library detects fake timers and advances them through a `jest` global, which
    // does not exist under Vitest. Without this shim every user-event call waits forever.
    (globalThis as { jest?: unknown }).jest = { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) };
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    delete (globalThis as { jest?: unknown }).jest;
  });

  it("renders an initial array of the default size with accessible controls", () => {
    setup();
    expect(barValues()).toHaveLength(24);
    expect(screen.getByLabelText("Algorithm")).toHaveValue("bubble");
    expect(screen.getByRole("toolbar", { name: /playback/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Custom array")).toBeInTheDocument();
  });

  describe("custom array", () => {
    it("uses exactly the submitted values, including negatives and duplicates", async () => {
      const user = setup();
      await user.type(screen.getByLabelText("Custom array"), "5, 3, -8, 12, 3");
      await user.click(screen.getByRole("button", { name: "Use these values" }));
      expect(barValues()).toEqual([5, 3, -8, 12, 3]);
      expect(screen.getByTestId("size-value")).toHaveTextContent("5");
      expect(screen.queryByRole("alert")).toBeNull();
    });

    it("sorts the submitted values correctly when played to the end", async () => {
      const user = setup("merge");
      await user.type(screen.getByLabelText("Custom array"), "9 -2 7 7 0 4");
      await user.click(screen.getByRole("button", { name: "Use these values" }));
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      expect(barValues()).toEqual([-2, 0, 4, 7, 7, 9]);
    });

    it.each([
      ["", /at least two/i],
      ["3,abc,7", /entry 2.*not a whole number/i],
      ["2.5, 1", /decimal/i],
      ["1,,2", /empty entry/i],
      ["1, 5000", /out of range/i],
    ])("rejects %j with a useful message and leaves the array unchanged", async (text, message) => {
      const user = setup();
      const before = barValues();
      const input = screen.getByLabelText("Custom array");
      if (text) await user.type(input, text);
      await user.click(screen.getByRole("button", { name: "Use these values" }));
      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent(message);
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input.getAttribute("aria-describedby")).toContain(alert.id);
      expect(barValues()).toEqual(before);
    });

    it("clears the error after a valid submission", async () => {
      const user = setup();
      const input = screen.getByLabelText("Custom array");
      await user.type(input, "x,1");
      await user.click(screen.getByRole("button", { name: "Use these values" }));
      expect(screen.getByRole("alert")).toBeInTheDocument();
      await user.clear(input);
      await user.type(input, "2,1");
      await user.click(screen.getByRole("button", { name: "Use these values" }));
      expect(screen.queryByRole("alert")).toBeNull();
      expect(input).not.toHaveAttribute("aria-invalid");
    });
  });

  describe("generation", () => {
    it("New array changes the values, Shuffle keeps the multiset, Reset array restores the original", async () => {
      const user = setup();
      const original = barValues();
      await user.click(screen.getByRole("button", { name: /new array/i }));
      const generated = barValues();
      expect(generated).not.toEqual(original);
      await user.click(screen.getByRole("button", { name: /shuffle/i }));
      const shuffledVals = barValues();
      expect(sortedAsc(shuffledVals)).toEqual(sortedAsc(generated));
      await user.click(screen.getByRole("button", { name: "Reset array" }));
      expect(barValues()).toEqual(generated);
    });

    it("array-type presets produce the expected shapes", async () => {
      const user = setup();
      await user.selectOptions(screen.getByLabelText("Array type"), "reversed");
      const rev = barValues();
      expect(rev).toEqual([...rev].sort((a, b) => b - a));
      await user.selectOptions(screen.getByLabelText("Array type"), "duplicates");
      expect(new Set(barValues()).size).toBeLessThanOrEqual(5);
    });

    it("changing the size regenerates an array of that size", async () => {
      setup();
      const slider = screen.getByLabelText(/array size/i);
      await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        setter.call(slider, "40");
        slider.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect(barValues()).toHaveLength(40);
    });
  });

  describe("playback", () => {
    it("plays, pauses, and resumes from the same step", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(2000);
      const atPause = stepCounter();
      expect(atPause).toBeGreaterThan(0);
      await user.click(screen.getByRole("button", { name: "Pause" }));
      advance(5000);
      expect(stepCounter()).toBe(atPause);
      await user.click(screen.getByRole("button", { name: "Resume" }));
      advance(2000);
      expect(stepCounter()).toBeGreaterThan(atPause);
    });

    it("steps forward and backward, with the boundary buttons disabled", async () => {
      const user = setup();
      expect(screen.getByRole("button", { name: "Step backward" })).toBeDisabled();
      await user.click(screen.getByRole("button", { name: "Step forward" }));
      expect(stepCounter()).toBe(1);
      await user.click(screen.getByRole("button", { name: "Step forward" }));
      expect(stepCounter()).toBe(2);
      await user.click(screen.getByRole("button", { name: "Step backward" }));
      expect(stepCounter()).toBe(1);
    });

    it("stepping backward restores the exact earlier array", async () => {
      const user = setup("insertion");
      await user.type(screen.getByLabelText("Custom array"), "4 3 2 1");
      await user.click(screen.getByRole("button", { name: "Use these values" }));
      const snapshots = [barValues()];
      for (let i = 0; i < 6; i++) {
        await user.click(screen.getByRole("button", { name: "Step forward" }));
        snapshots.push(barValues());
      }
      for (let i = 5; i >= 0; i--) {
        await user.click(screen.getByRole("button", { name: "Step backward" }));
        expect(barValues()).toEqual(snapshots[i]);
      }
    });

    it("Restart returns to step 0 and the initial array, and stops", async () => {
      const user = setup();
      const initial = barValues();
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(3000);
      await user.click(screen.getByRole("button", { name: "Restart" }));
      expect(stepCounter()).toBe(0);
      expect(barValues()).toEqual(initial);
      advance(5000);
      expect(stepCounter()).toBe(0);
    });

    it("Skip to end shows the sorted array, marks every bar sorted, and offers Replay", async () => {
      const user = setup("quick");
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      const vals = barValues();
      expect(vals).toEqual(sortedAsc(vals));
      screen.getAllByTestId("bar").forEach((b) => expect(b).toHaveAttribute("data-state", "sorted"));
      expect(screen.getByRole("button", { name: "Replay" })).toBeEnabled();
      expect(screen.getByTestId("status")).toHaveTextContent(/sorted/i);
    });

    it("a higher speed gets further in the same time", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(1000);
      const slow = stepCounter();
      await user.click(screen.getByRole("button", { name: "Restart" }));
      await user.selectOptions(screen.getByLabelText("Speed"), "32");
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(1000);
      expect(stepCounter()).toBeGreaterThan(slow * 5);
    });

    it("the scrubber seeks to a step", async () => {
      setup();
      const scrub = screen.getByLabelText(/^step \d+ of/i);
      await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        setter.call(scrub, "10");
        scrub.dispatchEvent(new Event("input", { bubbles: true }));
      });
      expect(stepCounter()).toBe(10);
    });
  });

  describe("cancellation of previous runs", () => {
    it("changing the algorithm mid-run stops playback and starts the new algorithm at step 0", async () => {
      const user = setup("bubble");
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(2000);
      expect(stepCounter()).toBeGreaterThan(0);
      await user.selectOptions(screen.getByLabelText("Algorithm"), "merge");
      expect(stepCounter()).toBe(0);
      expect(screen.getByRole("heading", { name: "Merge Sort" })).toBeInTheDocument();
      advance(10_000);
      expect(stepCounter()).toBe(0);
      expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
    });

    it("generating a new array mid-run leaves no stale highlights or progress", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(1500);
      await user.click(screen.getByRole("button", { name: /new array/i }));
      expect(stepCounter()).toBe(0);
      advance(10_000);
      expect(stepCounter()).toBe(0);
      screen.getAllByTestId("bar").forEach((b) => expect(b).toHaveAttribute("data-state", "idle"));
    });

    it("submitting a custom array mid-run cancels the run", async () => {
      const user = setup();
      await user.click(screen.getByRole("button", { name: "Play" }));
      advance(1500);
      await user.type(screen.getByLabelText("Custom array"), "3 2 1");
      await user.click(screen.getByRole("button", { name: "Use these values" }));
      expect(stepCounter()).toBe(0);
      advance(10_000);
      expect(stepCounter()).toBe(0);
      expect(barValues()).toEqual([3, 2, 1]);
    });
  });

  describe("keyboard", () => {
    it("Space toggles play and arrows step when the visualization has focus", async () => {
      const user = setup();
      const viz = screen.getByTestId("viz");
      viz.focus();
      await user.keyboard("{ArrowRight}");
      expect(stepCounter()).toBe(1);
      await user.keyboard("{ArrowLeft}");
      expect(stepCounter()).toBe(0);
      await user.keyboard(" ");
      advance(2000);
      expect(stepCounter()).toBeGreaterThan(0);
      await user.keyboard(" ");
      const paused = stepCounter();
      advance(3000);
      expect(stepCounter()).toBe(paused);
    });

    it("does not hijack arrow keys while typing in the custom array field", async () => {
      const user = setup();
      await user.type(screen.getByLabelText("Custom array"), "1 2{ArrowLeft}");
      expect(stepCounter()).toBe(0);
    });
  });

  describe("algorithm differences are shown honestly", () => {
    it("counting sort reports zero comparisons and non-zero reads/writes after running", async () => {
      const user = setup("counting");
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      expect(screen.getByTestId("stat-comparisons")).toHaveTextContent("0");
      expect(Number(screen.getByTestId("stat-reads").textContent)).toBeGreaterThan(0);
      expect(Number(screen.getByTestId("stat-writes").textContent)).toBeGreaterThan(0);
    });

    it("merge sort reports writes but zero swaps", async () => {
      const user = setup("merge");
      await user.click(screen.getByRole("button", { name: "Skip to end" }));
      expect(screen.getByTestId("stat-swaps")).toHaveTextContent("0");
      expect(Number(screen.getByTestId("stat-writes").textContent)).toBeGreaterThan(0);
    });

    it("shows the information panel for the selected algorithm with accurate complexity", async () => {
      const user = setup("quick");
      const panel = screen.getByRole("heading", { name: "Quick Sort" }).closest("section")!;
      expect(within(panel).getByText("O(n²)")).toBeInTheDocument(); // worst case
      expect(within(panel).getByText("Not stable")).toBeInTheDocument();
      await user.selectOptions(screen.getByLabelText("Algorithm"), "merge");
      const merge = screen.getByRole("heading", { name: "Merge Sort" }).closest("section")!;
      expect(within(merge).getByText("Stable")).toBeInTheDocument();
    });
  });
});
