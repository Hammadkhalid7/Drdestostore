import type { ReactNode } from "react";

export default function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">
            {eyebrow}
          </p>
        )}
        <h1 className="m-0 font-display text-[26px] leading-tight text-ink sm:text-[30px]">
          {title}
        </h1>
        {subtitle && <p className="mt-2 text-sm text-ink/50">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2.5">{action}</div>}
    </div>
  );
}
