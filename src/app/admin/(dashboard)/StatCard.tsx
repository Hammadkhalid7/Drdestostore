import type { LucideIcon } from "lucide-react";
import { CARD } from "./adminUi";

type Tone = "neutral" | "good" | "warning" | "info";

const TONE_STYLES: Record<Tone, string> = {
  neutral: "bg-ink/5 text-ink/60",
  good: "bg-[#eef4ec] text-[#5c7653]",
  warning: "bg-[#fff4e5] text-[#9b6b2d]",
  info: "bg-[#eaf1fb] text-[#3b6aa0]",
};

export default function StatCard({
  icon: Icon,
  label,
  value,
  tone = "neutral",
  hint,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  tone?: Tone;
  hint?: string;
}) {
  return (
    <div className={`${CARD} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[13px] text-ink/50">{label}</span>
          <strong className="mt-1.5 block font-sans text-[28px] font-bold leading-none tabular-nums text-ink">
            {value}
          </strong>
          {hint && <span className="mt-1.5 block text-xs text-ink/40">{hint}</span>}
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${TONE_STYLES[tone]}`}>
          <Icon size={18} strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}
