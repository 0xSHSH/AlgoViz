// @vitest-environment jsdom
import { render, screen, fireEvent } from "@testing-library/react";
import { it, expect } from "vitest";
import Learn from "./learn";
it("switches lesson, visits goal, rewinds and validates edits", () => {
  render(<Learn />);
  fireEvent.change(screen.getByLabelText("Lesson"), {
    target: { value: "A*" },
  });
  fireEvent.click(screen.getByText("Finish"));
  expect(screen.getByRole("status")).toHaveTextContent("Shortest distance: 7");
  fireEvent.click(screen.getByText("Reset"));
  expect(screen.getByRole("status")).toHaveTextContent("Directed");
  fireEvent.change(screen.getByLabelText(/Edges/), {
    target: { value: "3 8" },
  });
  fireEvent.click(screen.getByText("Apply graph"));
  expect(screen.getByRole("alert")).toHaveTextContent("Previous graph");
});
