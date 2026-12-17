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
            const { containerStyle, titleStyle, bodyStyle, accentTextStyle } =
              getCmsStyles(message.style);

            return (
              <article
                key={message.id}
                className="flex flex-col gap-5 rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-5"
                style={containerStyle}
              >
                <div className="mx-auto h-52 w-full shrink-0 overflow-hidden rounded-xl bg-[var(--color-mist)] sm:mx-0 sm:h-40 sm:w-32">
                  {message.image ? (
                    <img
                      src={assetUrl(message.image)}
                      alt={name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--color-ink-muted)]">
                      <UserRound size={48} strokeWidth={1.4} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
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
                  <p
                    className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--color-ink-soft)]"
                    style={bodyStyle}
                  >
                    {body}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
