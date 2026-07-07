"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LanguageSwitcher() {
  const pathname = usePathname();
  const swap = (target: "fr" | "en") =>
    pathname.replace(/^\/(fr|en)/, `/${target}`) || `/${target}`;
  return (
    <nav className="flex gap-2 text-sm">
      <Link href={swap("fr")}>FR</Link>
      <span>/</span>
      <Link href={swap("en")}>EN</Link>
    </nav>
  );
}
