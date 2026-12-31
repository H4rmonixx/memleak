import Link from "next/link";
import { Logo } from "@/components/Logo";

const links = [
  { label: "Home", href: "/" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "My study sets", href: "/dashboard#study-set-collections" },
];

export function Footer() {
  return (
    // Horizontal padding and width match the site header.
    <footer className="bg-white px-4 py-6 text-sm text-slate-500 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <p className="flex items-center gap-2.5">
          <Logo className="w-5" />© MemLeak
        </p>
        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="transition-colors hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-700"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
