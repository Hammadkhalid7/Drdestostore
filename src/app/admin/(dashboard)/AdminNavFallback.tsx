import Link from "next/link";
import { NAV_ITEMS } from "./AdminNav";

export default function AdminNavFallback() {
  return (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-ink/65 transition-all duration-150 hover:translate-x-0.5 hover:bg-gold/10 hover:text-gold-dark"
          >
            <Icon size={17} strokeWidth={2} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
