"use client";

import { useId, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { clientApi } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export function NewsletterSection() {
  const { lang } = useI18n();
  const emailId = useId();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  const bn = lang === "bn";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    try {
      await clientApi<{ success: boolean }>("/public/subscribers", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setState("done");
      setMessage(
        bn ? "সাবস্ক্রাইবের জন্য ধন্যবাদ!" : "Thank you for subscribing!",
      );
      setEmail("");
    } catch (err) {
      setState("error");
      setMessage(
        (err as Error).message ||
          (bn
            ? "আগে থেকেই সাবস্ক্রাইব করা বা ইমেইলটি সঠিক নয়।"
            : "Already subscribed or invalid email."),
      );
    }
  };

  return (
    <section className="bg-white pb-10 pt-4">
      <div className="container-site">
        <div className="relative overflow-hidden rounded-2xl bg-[#087f42] px-6 py-9 text-center shadow-[0_14px_34px_rgba(0,148,68,0.22)] sm:px-12 sm:py-10">
          {/* Decorative circular arcs matching reference banner */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full border-[26px] border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full border-[28px] border-white/10"
          />

          <div className="relative z-10 mx-auto max-w-xl">
            <h2 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {bn
                ? "নিয়মিত নিউজলেটার পেতে সাবস্ক্রাইব করুন"
                : "Subscribe to get our regular newsletter"}
            </h2>

            <label
              htmlFor={emailId}
              className="mx-auto mt-5 block max-w-md text-left text-sm font-semibold text-white"
            >
              {bn ? "ইমেইল ঠিকানা" : "Email address"}
            </label>
            <form
              onSubmit={submit}
              className="mx-auto mt-2 flex max-w-md flex-col gap-2 rounded-xl bg-white p-1.5 shadow-md sm:flex-row sm:items-center"
            >
              <input
                id={emailId}
                type="email"
                autoComplete="email"
                aria-label={bn ? "ইমেইল ঠিকানা" : "Email address"}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={bn ? "আপনার ইমেইল লিখুন" : "Enter your email"}
                className="h-10 flex-1 rounded-lg border-0 bg-white px-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-dark)]"
              />
              <button
                type="submit"
                disabled={state === "loading"}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#e8b65d] px-6 text-sm font-bold text-[#2b1a00] transition hover:brightness-95 disabled:opacity-60"
              >
                {state === "loading" ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : bn ? (
                  "সাবস্ক্রাইব"
                ) : (
                  "Subscribe"
                )}
              </button>
            </form>

            {message ? (
              <p
                role={state === "error" ? "alert" : "status"}
                className={`mt-3 inline-flex items-center gap-1.5 text-sm font-medium ${
                  state === "done" ? "text-emerald-100" : "text-red-100"
                }`}
              >
                {state === "done" && <CheckCircle2 size={15} />}
                {message}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
