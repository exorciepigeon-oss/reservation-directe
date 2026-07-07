"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LanguageSwitcher() {
  const pathname = usePathname();
  const swap = (target: "fr" | "en") =>
    pathname.replace(/^\/(fr|en)/, `/${target}`) || `/${target}`;
  return (
    <nav className="flex gap-3 text-xs tracking-caps text-[var(--color-text-secondary)]">
      <Link href={swap("fr")} className="hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">FR</Link>
      <Link href={swap("en")} className="hover:text-[var(--foreground)] hover:underline underline-offset-4 transition">EN</Link>
    </nav>
  );
}
