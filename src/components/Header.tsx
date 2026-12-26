"use client";

import { useEffect, useState } from "react";
import { Menu, MessageSquareText, MonitorActivity, Search, User, X, Info } from "lucide-react";
import Link from "next/link";
import { DropdownLink } from "@/components/DropdownLink";
import { Logo } from "@/components/Logo";
import { logoutAction } from "@/app/actions/auth";

type HeaderUser = {
  name?: string | null;
};

export function Header({ user = null }: { user?: HeaderUser | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const profileLabel = user?.name || "Profile";

  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const closeDrawer = () => setMobileOpen(false);

  return (
    <header className="px-5 py-4 shadow-md sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
        <div className="text-2xl font-bold">
          <Link href="/" className="flex items-center gap-3">
            <Logo className="w-12"/>
            <span>MemLeak</span>
          </Link>
        </div>

        <div className="flex items-center md:gap-3 gap-1">
          <button
            type="button"
            aria-label="Search"
            className="p-1 rounded-md hover:bg-violet-200 hover:cursor-pointer transition-colors"
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-1 rounded-md hover:bg-violet-200 hover:cursor-pointer transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div
            onClick={closeDrawer}
            aria-hidden={!mobileOpen}
            className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 md:hidden ${
              mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
          />

          <nav
            aria-label="Navigation"
            className={`fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] bg-white shadow-xl transition-transform duration-300 ease-out md:static md:z-auto md:w-auto md:max-w-none md:bg-transparent md:p-0 md:shadow-none md:translate-x-0 md:transition-none ${
              mobileOpen ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <div className="flex items-center text-white justify-between bg-violet-900 p-4 mb-2 md:hidden">
              <div className="flex gap-2 items-center">
                <Logo />
                <span>Menu</span>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={closeDrawer}
                className="rounded-md p-1 hover:bg-zinc-100 hover:cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ul className="flex flex-col gap-4 text-sm md:flex-row md:items-center p-4 md:p-0">
              <li>
                <Link
                  href="/"
                  onClick={closeDrawer}
                  className="flex items-center gap-2 md:gap-1 hover:text-violet-700 transition-colors"
                >
                  <MessageSquareText className="w-4 h-4" />
                  <span>Forum</span>
                </Link>
              </li>

              <DropdownLink
                label={
                  <span className="flex items-center gap-2 md:gap-1">
                    <Info className="w-4 h-4" />
                    <span>About</span>
                  </span>
                }
                labelClassName="hover:text-violet-700 transition-colors"
                inline={mobileOpen}
                onNavigate={closeDrawer}
                items={[
                  { id: "study", label: "Start Learning", href: "/study" },
                  { id: "rename", label: "Change Name", href: "/rename" },
                  { id: "delete", label: "Delete Set", href: "/delete" },
                ]}
              />

              {user && (
                <li>
                  <Link
                    href="/dashboard"
                    onClick={closeDrawer}
                    className="flex items-center gap-2 md:gap-1 hover:text-violet-700 transition-colors"
                  >
                    <MonitorActivity className="w-5 h-5" />
                    <span>Dashboard</span>
                  </Link>
                </li>
              )}

              <li>
                {user ? (
                  <DropdownLink
                    label={
                      <span className="flex items-center gap-2 md:gap-1">
                        <User className="w-5 h-5" />
                        <span>{profileLabel}</span>
                      </span>
                    }
                    labelClassName="hover:text-violet-700 transition-colors"
                    items={[
                      { id: "study", label: "Start Learning", href: "/study" },
                      { id: "rename", label: "Change Name", href: "/rename" },
                      { id: "delete", label: "Delete Set", href: "/delete" },
                      { id: "logout", label: "Log out", action: logoutAction },
                    ]}
                    inline={mobileOpen}
                    onNavigate={closeDrawer}
                  />
                ) : (
                  <Link
                    href="/login"
                    onClick={closeDrawer}
                    className="block w-full text-center md:inline-block md:w-auto rounded-md bg-violet-600 px-3 py-1.5 text-white hover:bg-violet-700 transition-colors"
                  >
                    Get Started
                  </Link>
                )}
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}