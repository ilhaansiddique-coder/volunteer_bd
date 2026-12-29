"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Upload } from "lucide-react";
import { clientApi } from "@/lib/api";
import { PasswordInput } from "@/components/password-input";
import { authHeaders } from "@/lib/session";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface MemberCategory {
  key: string;
  labelEn: string;
  labelBn?: string;
  fee?: number;
  descEn?: string;
  descBn?: string;
}

const DECLARATIONS: Record<string, { en: string; bn: string }> = {
  general: {
    en: "I declare that the information provided above is true and accurate. I commit to upholding the laws, ideals, and policies of Volunteer Bangladesh Trust and fulfilling my duties as a General Member.",
    bn: "আমি এই মর্মে অঙ্গীকার করছি যে, উপরে প্রদত্ত সকল তথ্য সত্য ও নির্ভুল। আমি ভলান্টিয়ার বাংলাদেশ ট্রাস্ট-এর আইন, আদর্শ ও নীতিমালা মেনে সাধারণ সদস্য হিসেবে দায়িত্ব পালন করব।",
  },
  donor: {
    en: "I declare that the information provided above is true and accurate, and I commit to upholding the policies, values, and responsibilities of Volunteer Bangladesh Trust as a Donor Member.",
    bn: "আমি এই মর্মে অঙ্গীকার করছি যে, উপরে প্রদত্ত সকল তথ্য সত্য ও নির্ভুল। আমি ভলান্টিয়ার বাংলাদেশ ট্রাস্ট-এর নীতিমালা ও দাতা সদস্য হিসেবে দায়িত্ব পালন করব।",
  },
  lifetime: {
    en: "I declare that the information provided above is true and accurate, and I commit to upholding the policies, values, and responsibilities of Volunteer Bangladesh Trust as a Lifetime Member.",
    bn: "আমি এই মর্মে অঙ্গীকার করছি যে, উপরে প্রদত্ত সকল তথ্য সত্য ও নির্ভুল। আমি ভলান্টিয়ার বাংলাদেশ ট্রাস্ট-এর নীতিমালা ও আজীবন সদস্য হিসেবে দায়িত্ব পালন করব।",
  },
  volunteer: {
    en: "I declare that the information provided above is true and accurate, and I commit to upholding the policies, values, and responsibilities of Volunteer Bangladesh Trust as a Volunteer.",
    bn: "আমি এই মর্মে অঙ্গীকার করছি যে, উপরে প্রদত্ত সকল তথ্য সত্য ও নির্ভুল। আমি ভলান্টিয়ার বাংলাদেশ ট্রাস্ট-এর নীতিমালা ও স্বেচ্ছাসেবক হিসেবে দায়িত্ব পালন করব।",
  },
};

function inputClass(extra = "") {
  return cn(
    "mt-1.5 w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-sm font-normal text-[var(--color-ink)] shadow-sm outline-none transition placeholder:text-[var(--color-ink-muted)] hover:border-[var(--color-primary)]/50 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)]",
    extra,
  );
}

export function MembershipForm() {
  const { lang } = useI18n();
  const bn = lang === "bn";

  const [categories, setCategories] = useState<MemberCategory[]>([]);
  const [category, setCategory] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{
    memberId: string;
    status: string;
  } | null>(null);

  useEffect(() => {
    clientApi<MemberCategory[]>("/public/member-categories")
      .then((list) => {
        setCategories(list);
        if (list.length) setCategory(list[0].key);
      })
      .catch(() => setCategories([]));
  }, []);

  const selected = useMemo(
    () => categories.find((c) => c.key === category),
    [categories, category],
  );

  const declaration = DECLARATIONS[category] ?? DECLARATIONS.general;

  const handlePhotoChange = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/.test(file.type)) {
      setState("error");
      setMessage(
        bn
          ? "ছবিটি PNG, JPEG অথবা WebP ফরম্যাটের হতে হবে।"
          : "Photo must be a PNG, JPEG, or WebP image.",
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setState("error");
      setMessage(
        bn ? "ছবির আকার সর্বোচ্চ ২ এমবি হতে পারবে।" : "Photo must be under 2 MB.",
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhoto(String(reader.result));
      setPhotoName(file.name);
      if (state === "error") {
        setState("idle");
        setMessage("");
      }
    };
    reader.readAsDataURL(file);
  };

  const opt = (val: FormDataEntryValue | undefined) => {
    const s = String(val || "").trim();
    return s || undefined;
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    if (data.password !== data.confirmPassword) {
      setState("error");
      setMessage(bn ? "পাসওয়ার্ড দুটি মিলছে না।" : "Passwords do not match.");
      return;
    }

    const contact = String(data.contact || "").trim();
    const isEmail = contact.includes("@");
    setState("loading");
    setMessage("");
    try {
      const payload = {
        category,
        fullName: String(data.fullName || "").trim(),
        mobile: isEmail ? opt(data.extraMobile) : contact,
        email: isEmail ? contact.toLowerCase() : opt(data.extraEmail)?.toLowerCase(),
        password: String(data.password || ""),
        consent: data.consent === "on",
        fatherName: opt(data.fatherName),
        motherName: opt(data.motherName),
        birthDate: opt(data.birthDate),
        nidNo: opt(data.nidNo),
        profession: opt(data.profession),
        education: opt(data.education),
        institution: opt(data.institution),
        presentAddress: opt(data.presentAddress),
        permanentAddress: opt(data.permanentAddress),
        emergencyContact: opt(data.emergencyContact),
        emergencyMobile: opt(data.emergencyMobile),
        volunteerExperience: opt(data.volunteerExperience),
        ...(photo ? { photo } : {}),
      };
      const res = await clientApi<{
        success: boolean;
        memberId: string;
        status: string;
        message: string;
      }>("/public/members", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      setResult({ memberId: res.memberId, status: res.status });
      setState("done");
      setMessage(res.message);
      setPhoto("");
      setPhotoName("");
      form.reset();
    } catch (err) {
      setState("error");
      setMessage((err as Error).message);
    }
  };

  const statusChip = (s: string) =>
    cn(
      "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
      s === "APPROVED" &&
        "bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]",
      s === "REJECTED" &&
        "bg-[var(--color-crimson-light)] text-[var(--color-crimson)]",
      s === "PENDING" && "bg-[var(--color-gold-lighter)] text-[#6b4700]",
    );

  if (state === "done" && result) {
    return (
      <div className="rounded-2xl border border-[var(--color-primary-light)] bg-white p-8 text-center shadow-[var(--shadow-card)]">
        <CheckCircle2
          size={44}
          className="mx-auto text-[var(--color-primary)]"
        />
        <h2 className="mt-4 text-2xl font-bold">
          {bn ? "আবেদন জমা হয়েছে!" : "Application submitted!"}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-ink-soft)]">
          {message}
        </p>
        <div className="mx-auto mt-6 max-w-sm rounded-xl border border-black/5 bg-[var(--color-mist)] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">
            {bn ? "সদস্য রেফারেন্স" : "Member reference"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[var(--color-royal)]">
            {result.memberId}
          </p>
          <div
            className={cn(
              "mt-3 flex justify-center",
              statusChip(result.status),
            )}
          >
            {result.status === "APPROVED"
              ? bn
                ? "অনুমোদিত"
                : "Approved"
              : result.status === "REJECTED"
                ? bn
                  ? "বাতিল করা হয়েছে"
                  : "Rejected"
                : bn
                  ? "বিবেচনাধীন"
                  : "Pending review"}
          </div>
          <p className="mt-3 text-xs text-[var(--color-ink-soft)]">
            {bn
              ? "এই রেফারেন্স দিয়ে /membership পৃষ্ঠায় স্থিতি দেখুন। অনুমোদনের পর সদস্য ফি প্রদান করুন।"
              : "Use this reference to track your status on the Membership page. Pay your membership fee once approved."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setState("idle");
            setResult(null);
            setMessage("");
            setCategory(categories[0]?.key || "");
          }}
          className="mt-6 rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
        >
          {bn ? "আরেকটি আবেদন" : "Submit another application"}
        </button>
      </div>
    );
  }

  return (
    <form
      onInvalidCapture={(event) => {
        let parent = (event.target as HTMLElement).parentElement;
        while (parent) {
          if (parent instanceof HTMLDetailsElement) parent.open = true;
          parent = parent.parentElement;
        }
      }}
      onSubmit={submit}
      className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)] sm:p-8"
    >
      {/* Category selection */}
      <div className="grid gap-3 sm:grid-cols-2">
        {categories.map((c) => {
          const active = c.key === category;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              aria-pressed={active}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border-2 p-4 text-left transition",
                active
                  ? "border-[var(--color-primary)] bg-[var(--color-primary-lighter)]"
                  : "border-black/5 bg-white hover:border-[var(--color-primary-light)]",
              )}
            >
              <div>
                <p
                  className={cn(
                    "font-bold",
                    active
                      ? "text-[var(--color-primary-dark)]"
                      : "text-[var(--color-ink)]",
                  )}
                >
                  {bn ? c.labelBn || c.labelEn : c.labelEn}
                </p>
              </div>
              <div
                className={cn(
                  "h-5 w-5 shrink-0 rounded-full border-2",
                  active
                    ? "border-[var(--color-primary)]"
                    : "border-[var(--color-ink-faint)]",
                )}
              >
                {active ? (
                  <div className="m-1 h-2.5 w-2.5 rounded-full bg-[var(--color-primary)]" />
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
      {selected && selected.key !== "donor" && Number(selected.fee) > 0 ? (
        <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-sm font-extrabold text-emerald-900">
          <strong>
            {bn ? "সদস্যপদ ফি" : "Membership fee"}: ৳
            {selected.fee?.toLocaleString("en-US")}
            {selected.key === "general" || selected.key === "donor"
              ? bn
                ? " / মাস"
                : " / month"
              : bn
                ? " (এককালীন)"
                : " (one-time)"}
          </strong>
        </p>
      ) : null}

      <p className="mt-4 text-sm text-[var(--color-ink-soft)]">
        {bn
          ? "* চিহ্নিত তথ্য আবশ্যক। অন্য তথ্য ঐচ্ছিক।"
          : "Fields marked * are required. Other details are optional."}
      </p>

      {/* Required account/personal info */}
      <SectionTitle>
        {bn ? "ব্যক্তিগত তথ্য" : "Personal information"}
      </SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={bn ? "পূর্ণ নাম *" : "Full name *"}>
          <input
            name="fullName"
            autoComplete="name"
            required
            className={inputClass()}
          />
        </Field>
        <Field label={bn ? "ইমেইল অথবা মোবাইল নম্বর *" : "Email or Mobile number *"}>
          <input
            name="contact"
            type="text"
            autoComplete="username"
            required
            maxLength={254}
            placeholder={bn ? "ইমেইল অথবা মোবাইল নম্বর" : "Email address or mobile number"}
            className={inputClass()}
          />
        </Field>
        <Field label={bn ? "পাসওয়ার্ড *" : "Set password *"}>
          <PasswordInput
            name="password"
            autoComplete="new-password"
            minLength={6}
            maxLength={128}
            required
            className={inputClass()}
          />
        </Field>
        <Field label={bn ? "পাসওয়ার্ড আবার লিখুন *" : "Retype password *"}>
          <PasswordInput
            name="confirmPassword"
            autoComplete="new-password"
            minLength={6}
            maxLength={128}
            required
            className={inputClass()}
          />
        </Field>
      </div>

      {/* Detailed application fields (optional/collapsible) */}
      <details className="mt-6 rounded-xl border border-black/10 bg-[var(--color-mist)]/40 p-4">
        <summary className="cursor-pointer text-sm font-bold text-[var(--color-primary-dark)]">
          {bn
            ? "বিস্তারিত তথ্য ও ছবি যুক্ত করুন (ঐচ্ছিক)"
            : "Add detailed profile, emergency contact & photo (optional)"}
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={bn ? "পিতার নাম" : "Father's name"}>
            <input name="fatherName" maxLength={120} className={inputClass()} />
          </Field>
          <Field label={bn ? "মাতার নাম" : "Mother's name"}>
            <input name="motherName" maxLength={120} className={inputClass()} />
          </Field>
          <Field label={bn ? "জন্ম তারিখ" : "Date of birth"}>
            <input name="birthDate" type="date" className={inputClass()} />
          </Field>
          <Field label={bn ? "জাতীয় পরিচয়পত্র নম্বর (NID)" : "National ID (NID) number"}>
            <input name="nidNo" maxLength={40} className={inputClass()} />
          </Field>
          <Field label={bn ? "পেশা" : "Occupation / Profession"}>
            <input name="profession" maxLength={120} className={inputClass()} />
          </Field>
          <Field label={bn ? "শিক্ষাগত যোগ্যতা" : "Education"}>
            <input name="education" maxLength={200} className={inputClass()} />
          </Field>
          <Field label={bn ? "প্রতিষ্ঠান" : "Organization / Institution"}>
            <input name="institution" maxLength={160} className={inputClass()} />
          </Field>
          <Field label={bn ? "বিকল্প মোবাইল (যদি থাকে)" : "Additional mobile (if email used above)"}>
            <input name="extraMobile" maxLength={30} className={inputClass()} />
          </Field>
          <Field label={bn ? "বর্তমান ঠিকানা" : "Present address"}>
            <input name="presentAddress" maxLength={300} className={inputClass()} />
          </Field>
          <Field label={bn ? "স্থায়ী ঠিকানা" : "Permanent address"}>
            <input name="permanentAddress" maxLength={300} className={inputClass()} />
          </Field>
          <Field label={bn ? "জরুরি যোগাযোগের নাম" : "Emergency contact name"}>
            <input name="emergencyContact" maxLength={120} className={inputClass()} />
          </Field>
          <Field label={bn ? "জরুরি যোগাযোগের মোবাইল" : "Emergency contact mobile"}>
            <input name="emergencyMobile" maxLength={30} className={inputClass()} />
          </Field>
          <div className="sm:col-span-2">
            <Field label={bn ? "স্বেচ্ছাসেবী অভিজ্ঞতা (যদি থাকে)" : "Prior volunteer experience (if any)"}>
              <input name="volunteerExperience" maxLength={200} className={inputClass()} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <span className="block text-sm font-semibold text-[var(--color-ink-soft)]">
              {bn ? "পাসপোর্ট সাইজ ছবি (PNG/JPG/WebP, সর্বোচ্চ ২ এমবি)" : "Passport-size photo (PNG/JPG/WebP, max 2 MB)"}
            </span>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-black/15 bg-white px-4 py-2 text-xs font-semibold hover:border-[var(--color-primary)]">
                <Upload size={14} /> {bn ? "ছবি নির্বাচন করুন" : "Upload photo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    handlePhotoChange(e.target.files?.[0]);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
              {photoName ? (
                <span className="text-xs text-[var(--color-ink-soft)]">{photoName}</span>
              ) : null}
            </div>
          </div>
        </div>
      </details>

      {selected && Number(selected.fee) > 0 ? (
        <p className="mt-6 rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-4 text-sm leading-relaxed text-[var(--color-primary-dark)]">
          {bn
            ? "এখন শুধু আবেদন জমা দিন। অনুমোদনের পর দান পৃষ্ঠায় “সদস্যপদের অনুদান” বেছে নিবন্ধিত ইমেইল বা মোবাইল দিয়ে আপনার ফি প্রদান করুন।"
            : "Submit your application first. After approval, select “Membership Donation” on the Donate page and use your registered email or phone to pay your saved membership fee."}
        </p>
      ) : (
        <p className="mt-6 rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-4 text-sm leading-relaxed text-[var(--color-primary-dark)]">
          {bn
            ? "স্বেচ্ছাসেবক সদস্যপদের জন্য কোনো ফি প্রয়োজন নেই। আপনার আবেদন জমা দিন।"
            : "No membership fee is required for Volunteer members. Submit your application to get started."}
        </p>
      )}

      {/* Per-category declaration */}
      <label className="mt-6 flex items-start gap-3 rounded-xl border border-black/5 bg-[var(--color-mist)] p-4">
        <input
          name="consent"
          type="checkbox"
          required
          className="mt-0.5 h-5 w-5 accent-[var(--color-primary)]"
        />
        <span className="text-sm text-[var(--color-ink-soft)]">
          {bn ? declaration.bn : declaration.en}{" "}
          <span className="font-semibold text-[var(--color-crimson)]">*</span>
        </span>
      </label>

      <button
        type="submit"
        disabled={state === "loading" || categories.length === 0}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-70 sm:w-auto"
      >
        {state === "loading" ? (
          <Loader2 size={16} className="animate-spin" />
        ) : null}
        {state === "loading"
          ? bn
            ? "জমা হচ্ছে…"
            : "Submitting…"
          : bn
            ? "আবেদন জমা দিন"
            : "Submit application"}
      </button>

      {message ? (
        <p
          role="alert"
          className={cn(
            "mt-4 flex items-center gap-2 text-sm",
            state === "done"
              ? "text-[var(--color-primary-dark)]"
              : "text-[var(--color-crimson)]",
          )}
        >
          {state === "done" ? <CheckCircle2 size={16} /> : null}
          {message}
        </p>
      ) : null}
    </form>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-4 mt-6 border-l-4 border-[var(--color-primary)] pl-3 text-base font-bold text-[var(--color-ink)] first:mt-0">
      {children}
    </h3>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
      {label}
      {children}
    </label>
  );
}
