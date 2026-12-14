"use client";
import {
  ChartNoAxesColumnIncreasing,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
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
    [visible, reveal] = useState(false),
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
  if (!user) {
    const inputStyle =
      "w-full min-w-0 rounded-lg border border-line bg-bg py-2.5 pl-10 pr-3 text-base placeholder:text-muted";
    const iconStyle =
      "pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted";
    return (
      <section
        aria-labelledby="auth-heading"
        className="auth-card w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-8"
      >
        <div className="mb-6 text-center">
          <ChartNoAxesColumnIncreasing
            aria-hidden="true"
            className="mx-auto mb-3 size-11 rounded-xl bg-accent/10 p-2 text-accent"
          />
          <h1 id="auth-heading" className="text-2xl font-bold tracking-tight">
            {register ? "Join AlgoViz" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {register
              ? "Save your arrays and track your progress."
              : "Sign in to continue your lessons."}
          </p>
        </div>
        <form
          className="grid grid-cols-1 gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            void submit(
              register ? "auth/sign-up/email" : "auth/sign-in/email",
              "POST",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          {register && (
            <label className="text-sm font-medium">
              Name
              <span className="relative mt-1.5 block">
                <UserRound size={18} className={iconStyle} aria-hidden="true" />
                <input
                  className={inputStyle}
                  placeholder="Your name"
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={100}
                />
              </span>
            </label>
          )}
          <label className="text-sm font-medium">
            Email
            <span className="relative mt-1.5 block">
              <Mail size={18} className={iconStyle} aria-hidden="true" />
              <input
                className={inputStyle}
                type="email"
                placeholder="you@example.com"
                name="email"
                autoComplete="email"
                required
              />
            </span>
          </label>
          <div>
            <label className="block text-sm font-medium" htmlFor="password">
              Password
            </label>
            <div className="relative mt-1.5">
              <LockKeyhole size={18} className={iconStyle} aria-hidden="true" />
              <input
                className={inputStyle + " pr-12"}
                id="password"
                type={visible ? "text" : "password"}
                placeholder={
                  register ? "At least 10 characters" : "Enter your password"
                }
                name="password"
                minLength={10}
                maxLength={128}
                autoComplete={register ? "new-password" : "current-password"}
                required
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted hover:text-fg"
                onClick={() => reveal(!visible)}
              >
                {visible ? (
                  <EyeOff size={18} aria-hidden="true" />
                ) : (
                  <Eye size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
          {error && (
            <p className="break-words text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <button
            className="mt-1 min-h-11 rounded-lg bg-accent px-4 font-semibold text-accent-fg hover:opacity-90 disabled:opacity-60"
            disabled={busy}
          >
            {busy ? "Please wait…" : register ? "Register" : "Sign in"}
          </button>
          <p className="text-center text-sm text-muted">
            {register ? "Already registered? " : "New to AlgoViz? "}
            <button
              type="button"
              disabled={busy}
              className="font-semibold text-accent hover:underline"
              onClick={() => {
                toggle(!register);
                reveal(false);
                setError("");
              }}
            >
              {register ? "Use existing account" : "Create account"}
            </button>
          </p>
        </form>
      </section>
    );
  }
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">My learning</h1>
      {error && <p role="alert">{error}</p>}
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
        Open Saved arrays &amp; setups in Sorting, Compare or Searching to save
        and reload your inputs.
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
    </div>
  );
}
