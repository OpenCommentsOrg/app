import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteNav({ active }: { active: "home" | "feed" | "discussion" }) {
  return (
    <nav className="site-nav" aria-label="Primary navigation">
      <Link href="/" aria-current={active === "home" ? "page" : undefined}>Home</Link>
      <Link href="/feed" aria-current={active === "feed" ? "page" : undefined}>Feed</Link>
      <ThemeToggle />
    </nav>
  );
}
