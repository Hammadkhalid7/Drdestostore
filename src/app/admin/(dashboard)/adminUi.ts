// Shared style tokens for the admin dashboard, so every page uses the same
// card, button and table conventions instead of redefining them per-page.

export const CARD = "rounded-xl border border-ink/10 bg-white shadow-sm";

export const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-gold bg-gold px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:-translate-y-px hover:bg-gold-dark hover:shadow-md active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm";

export const BTN_SECONDARY =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-ink/15 bg-white px-5 py-2.5 text-sm font-medium text-ink/70 transition-all duration-150 hover:-translate-y-px hover:border-gold hover:bg-cream hover:text-ink hover:shadow-sm active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none";

export const BTN_DANGER =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-ink/15 bg-white px-4 py-2 text-xs font-medium text-red-600 transition-all duration-150 hover:-translate-y-px hover:border-red-400 hover:bg-red-50 hover:shadow-sm active:translate-y-0";

export const BTN_SMALL_SECONDARY =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-xs font-medium text-ink/70 transition-all duration-150 hover:-translate-y-px hover:border-gold hover:bg-cream hover:text-ink hover:shadow-sm active:translate-y-0";

export const INPUT =
  "rounded-lg border border-ink/15 bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors focus:border-gold focus:ring-1 focus:ring-gold/30";

export const INPUT_FULL = `w-full ${INPUT}`;

export const TABLE_HEAD =
  "border-b border-ink/10 bg-cream/60 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink/40";

export const TABLE_CELL = "border-b border-ink/8 px-4 py-4 text-[13px] align-middle";
