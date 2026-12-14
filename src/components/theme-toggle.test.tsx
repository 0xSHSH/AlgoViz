// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

vi.mock("next/navigation", () => ({ usePathname: () => "/sort" }));

describe("ThemeToggle", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("data-theme");
    localStorage.clear();
    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: false,
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(cleanup);

  it("switches between light and dark, sets the attribute, and remembers the choice", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(localStorage.getItem("algoviz-theme")).toBe("dark");
    await user.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("still switches when localStorage throws", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    render(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: /switch to dark/i }));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});

describe("NavLinks", () => {
  afterEach(cleanup);
  it("marks the current page and only links to pages that exist", () => {
    render(<NavLinks />);
    expect(screen.getByRole("link", { name: "Sorting" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Algorithm guide" })).not.toHaveAttribute("aria-current");
    for (const a of screen.getAllByRole("link")) expect(a.getAttribute("href")).toMatch(/^\/(sort|compare|search|algorithms|learn|account)$/);
  });
});
