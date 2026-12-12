import { useTranslation } from "react-i18next";
import { Check, Loader2, Trophy } from "lucide-react";
import { useQuestionVote } from "@/hooks/useQuestionVote";
import { percentages, remaining, winnerId } from "@/lib/landing/featured";
import { trackEvent } from "@/lib/analytics";

/** Vote on next week's question: one click, then bars; results stay hidden before the own vote. */
export function QuestionVote() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("de") ? "de" : "en";
  const { state, vote } = useQuestionVote();
  const data = state.data;

  if (state.isLoading) {
    return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{t("start.vote.loading")}</p>;
  }
  if (!data?.round || !data.options?.length) return <p className="text-lg text-muted-foreground">{t("start.vote.empty")}</p>;

  const { round, options, counts, votedOptionId } = data;
  const showBars = !!counts;
  const pct = counts ? percentages(counts) : {};
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const winner = round.closed && counts ? winnerId(counts) : null;
  const left = remaining(round.endsAt);
  const status = vote.data?.status;

  const cast = (id: string) => {
    if (showBars || vote.isPending) return;
    vote.mutate(id, { onSuccess: (r) => trackEvent("next_question_vote", { result: r.status }) });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-2">
        <h3 className="font-display font-black uppercase tracking-tighter leading-[0.95]" style={{ fontSize: "clamp(1.5rem, 4vw, 2.75rem)" }}>
          {t("start.vote.title")}
        </h3>
        <p className="text-lg sm:text-xl">{round.closed ? t("start.vote.closed") : t("start.vote.intro")}</p>
      </div>

      <ul className="flex flex-col gap-3">
        {options.map((o) => {
          const text = (lang === "en" && o.text_en) || o.text_de;
          const mine = votedOptionId === o.id;
          const isWinner = winner === o.id;
          if (!showBars) {
            return (
              <li key={o.id}>
                <button
                  type="button"
                  disabled={vote.isPending}
                  onClick={() => cast(o.id)}
                  className="w-full border border-foreground px-5 py-4 text-left text-lg sm:text-xl font-bold leading-snug transition-colors hover:bg-foreground hover:text-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alert disabled:opacity-60"
                >
                  {text}
                </button>
              </li>
            );
          }
          return (
            <li key={o.id} className={`relative overflow-hidden border px-5 py-4 ${mine || isWinner ? "border-foreground border-2" : "border-foreground/40"}`}>
              <div aria-hidden="true" className={`absolute inset-y-0 left-0 ${isWinner || mine ? "bg-alert/35" : "bg-foreground/10"}`} style={{ width: `${pct[o.id] ?? 0}%` }} />
              <div className="relative flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-lg sm:text-xl font-bold leading-snug break-words">{text}</p>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold uppercase tracking-widest">
                    {isWinner && <span className="inline-flex items-center gap-1"><Trophy aria-hidden="true" className="h-3.5 w-3.5" />{t("start.vote.winner")}</span>}
                    {mine && <span className="inline-flex items-center gap-1"><Check aria-hidden="true" className="h-3.5 w-3.5" />{t("start.vote.yours")}</span>}
                    <span className="text-muted-foreground">{t("start.vote.votes", { count: counts?.[o.id] ?? 0 })}</span>
                  </p>
                </div>
                <p className="shrink-0 font-display text-3xl font-black leading-none">{pct[o.id] ?? 0}%</p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="space-y-1 text-sm text-muted-foreground" aria-live="polite">
        {!showBars && <p>{t("start.vote.hint")}</p>}
        {showBars && <p>{t("start.vote.total", { count: total })}</p>}
        {!round.closed && <p>{t("start.vote.remaining", left)}</p>}
        {round.closed && showBars && !winner && total > 0 && <p>{t("start.vote.tie")}</p>}
        {status === "already" && <p className="font-bold text-foreground">{t("start.vote.already")}</p>}
        {(vote.isError || (status && !["ok", "already", "closed"].includes(status))) && <p role="alert" className="font-bold text-alert">{t("start.vote.error")}</p>}
      </div>
    </div>
  );
}
