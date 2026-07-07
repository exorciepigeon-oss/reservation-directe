"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LanguageSwitcher() {
  const pathname = usePathname();
  const swap = (target: "fr" | "en") =>
    pathname.replace(/^\/(fr|en)/, `/${target}`) || `/${target}`;
  return (
    <nav className="flex gap-3 text-xs tracking-caps text-[var(--color-text-secondary)]">
      <Link href={swap("fr")} className="link-underline hover:text-[var(--foreground)] transition">FR</Link>
      <Link href={swap("en")} className="link-underline hover:text-[var(--foreground)] transition">EN</Link>
    </nav>
  );
}
