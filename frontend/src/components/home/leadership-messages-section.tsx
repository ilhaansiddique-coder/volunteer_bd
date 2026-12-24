import { UserRound } from "lucide-react";
import { getCmsStyles } from "@/lib/cms-style";
import { assetUrl } from "@/lib/api";
import { pickField } from "@/lib/lang";
import { getServerLang } from "@/lib/server-lang";
import type { LeadershipMessage } from "@/types";

export async function LeadershipMessagesSection({
  messages,
}: {
  messages: LeadershipMessage[];
}) {
  const lang = await getServerLang();
  if (!messages.length) return null;

  const isBangla = lang === "bn";

  return (
    <section className="bg-[var(--color-mist)] py-10 sm:py-14">
      <div className="container-site">
        <div className="mx-auto mb-7 max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-primary)]">
            {isBangla ? "আমাদের নেতৃত্ব" : "Our Leadership"}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--color-ink)] sm:text-3xl">
            {isBangla ? "নেতৃত্বের বার্তা" : "Messages from Our Leadership"}
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {messages.map((message) => {
            const name = pickField(lang, message.nameEn, message.nameBn);
            const body = pickField(lang, message.messageEn, message.messageBn);
            const isChairman = message.role === "CHAIRMAN";
            const roleLabel = isBangla
              ? isChairman
                ? "চেয়ারম্যানের বার্তা"
                : "সেক্রেটারির বার্তা"
              : isChairman
                ? "Chairman’s Message"
                : "Secretary’s Message";
            const designation = isBangla
              ? isChairman
                ? "চেয়ারম্যান, ভলান্টিয়ার বাংলাদেশ ট্রাস্ট"
                : "সেক্রেটারি, ট্রাস্টি বোর্ড"
              : isChairman
                ? "Chairman, Volunteer Bangladesh Trust"
                : "Secretary, Board of Trustees";
            const paragraphs = body
              .split(/\r?\n\s*\r?\n/)
              .map((paragraph) => paragraph.trim())
              .filter(Boolean);
            const { containerStyle, titleStyle, bodyStyle, accentTextStyle } =
              getCmsStyles(message.style);

            return (
              <article
                key={message.id}
                className="flow-root rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)] sm:p-5"
                style={containerStyle}
              >
                <div className="float-right mb-3 ml-4 h-48 w-36 overflow-hidden rounded-xl bg-[var(--color-mist)] sm:h-64 sm:w-48">
                  {message.image ? (
                    <img
                      src={assetUrl(message.image)}
                      alt={name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--color-ink-muted)]">
                      <UserRound size={56} strokeWidth={1.4} />
                    </div>
                  )}
                </div>
                <p
                  className="text-xs font-bold uppercase tracking-wide text-[var(--color-primary)]"
                  style={accentTextStyle}
                >
                  {roleLabel}
                </p>
                <h3
                  className="mt-1 text-lg font-bold text-[var(--color-ink)]"
                  style={titleStyle}
                >
                  {name}
                </h3>
                <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                  {designation}
                </p>
                <div className="mt-4 min-w-0">
                  {paragraphs.slice(0, 2).map((paragraph, index) => (
                    <p
                      key={index}
                      className={`whitespace-pre-line text-justify text-sm leading-relaxed text-[var(--color-ink-soft)]${index > 0 ? " mt-3" : ""}`}
                      style={bodyStyle}
                    >
                      {paragraph}
                    </p>
                  ))}
                  {paragraphs.length > 2 && (
                    <details className="group">
                      <summary
                        className="mt-2 w-fit cursor-pointer list-none text-sm font-bold text-[var(--color-primary)] marker:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
                        style={accentTextStyle}
                      >
                        <span className="group-open:hidden">
                          {isBangla ? "আরও পড়ুন" : "More"}
                        </span>
                        <span className="hidden group-open:inline">
                          {isBangla ? "কম দেখুন" : "Less"}
                        </span>
                      </summary>
                      <div className="mt-2 space-y-3">
                        {paragraphs.slice(2).map((paragraph, index) => (
                          <p
                            key={index}
                            className="whitespace-pre-line text-justify text-sm leading-relaxed text-[var(--color-ink-soft)]"
                            style={bodyStyle}
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
