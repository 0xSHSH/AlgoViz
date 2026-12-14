"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { api } from "@/components/library";
import { btn, field } from "@/components/array-setup";
import { CATALOG } from "@/lib/catalog";
import { SPEEDS } from "@/lib/engine/player";
type User = {
  email: string;
  stars: string[];
  done: string[];
  theme: string;
  defaultSpeed: number;
};
export function Account({ user }: { user?: User }) {
  const [error, setError] = useState(""),
    [register, toggle] = useState(false),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    try {
      if (user) {
        sessionStorage.setItem("av-speed", String(user.defaultSpeed));
        if (user.theme === "SYSTEM") {
          localStorage.removeItem("algoviz-theme");
          document.documentElement.removeAttribute("data-theme");
        } else {
          localStorage.setItem("algoviz-theme", user.theme.toLowerCase());
          document.documentElement.setAttribute(
            "data-theme",
            user.theme.toLowerCase(),
          );
        }
      } else sessionStorage.removeItem("av-speed");
    } catch {}
  }, [user]);
  async function submit(path: string, method = "POST", data?: unknown) {
    setBusy(true);
    try {
      await api(path, method, data);
      location.reload();
    } catch (e) {
      setError(String(e));
      setBusy(false);
    }
  }
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">My learning</h1>
      {error && <p role="alert">{error}</p>}
      {!user ? (
        <form
          className="grid gap-4 max-w-sm"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(
              register ? "auth/sign-up/email" : "auth/sign-in/email",
              "POST",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          {register && (
            <input
              aria-label="Name"
              className={field}
              placeholder="Name"
              name="name"
              required
              maxLength={100}
            />
          )}
          <input
            className={field}
            type="email"
            aria-label="Email"
            placeholder="Email"
            name="email"
            autoComplete="email"
            required
          />
          <input
            className={field}
            type="password"
            aria-label="Password"
            placeholder="Password · 10 characters minimum"
            name="password"
            minLength={10}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
            required
          />
          <button className={btn} disabled={busy}>
            {register ? "Register" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              toggle(!register);
              setError("");
            }}
          >
            {register ? "Use existing account" : "Create account"}
          </button>
        </form>
      ) : (
        <>
          <div className="flex flex-wrap gap-4 items-center break-all">
            {user.email}
            <button
              className={btn}
              disabled={busy}
              onClick={() => submit("auth/sign-out", "POST", {})}
            >
              Sign out
            </button>
          </div>
          <p>
            Open Saved arrays &amp; setups in Sorting, Compare or Searching to
            save and reload your inputs.
          </p>
          <form
            className="flex flex-wrap gap-3 items-center"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void submit("preferences", "PUT", {
                theme: form.get("theme"),
                defaultSpeed: Number(form.get("speed")),
              });
            }}
          >
            <label>
              Theme{" "}
              <select name="theme" className={field} defaultValue={user.theme}>
                {["SYSTEM", "LIGHT", "DARK"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Playback speed{" "}
              <select
                className={field}
                name="speed"
                defaultValue={user.defaultSpeed}
              >
                {SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
            </label>
            <button className={btn} disabled={busy}>
              Save preferences
            </button>
          </form>
          <h2 className="font-semibold text-xl">
            {user.done.length} of {CATALOG.length} lessons complete
          </h2>
          {CATALOG.map(({ slug, title, href }) => {
            const star = user.stars.includes(slug),
              done = user.done.includes(slug);
            return (
              <div
                className="flex gap-2 items-center flex-wrap border-b border-line pb-3"
                key={slug}
              >
                <Link className="mr-auto underline" href={href}>
                  {title}
                </Link>
                <button
                  className={btn}
                  disabled={busy}
                  aria-pressed={star}
                  onClick={() =>
                    star
                      ? submit("bookmarks/" + slug, "DELETE")
                      : submit("bookmarks", "POST", { slug })
                  }
                >
                  {star ? "★ Bookmarked" : "☆ Bookmark"}
                </button>
                <button
                  className={btn}
                  disabled={busy}
                  aria-pressed={done}
                  onClick={() =>
                    submit("progress/" + slug, done ? "DELETE" : "PUT")
                  }
                >
                  {done ? "✓ Complete" : "Mark complete"}
                </button>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
