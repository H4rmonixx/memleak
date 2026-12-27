"use client";

import { useEffect, useState } from "react";
import {
  BookOpenText,
  FlaskConical,
  Info,
  LogOut,
  Menu,
  MessageSquareText,
  MonitorActivity,
  MoreHorizontal,
  Search,
  User,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { DropdownButton } from "@/components/DropdownButton";
import { Logo } from "@/components/Logo";

export type HeaderUser = {
  name: string | null;
};

export function HeaderNavigation({ user }: { user: HeaderUser | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<
    "more" | "profile" | null
  >(null);
  const profileLabel = user?.name || "Profile";

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  function closeDrawer() {
    setMobileOpen(false);
    setOpenDropdown(null);
  }

  const moreItems = [
    {
      id: "about",
      label: "About",
      href: "/about",
      icon: <Info className="size-4" />,
    },
    {
      id: "test1",
      label: "Test 1",
      href: "/test1",
      icon: <FlaskConical className="size-4" />,
    },
  ];
  const profileItems = [
    {
      id: "logout",
      label: "Log out",
      action: logoutAction,
      icon: <LogOut className="size-4" />,
    },
    {
      id: "my-profile",
      label: "My profile",
      href: "/profile",
      icon: <UserRound className="size-4" />,
    },
    {
      id: "colleagues",
      label: "Colleagues",
      href: "/colleagues",
      icon: <UsersRound className="size-4" />,
    },
  ];

  return (
    <header className="relative z-20 bg-white px-4 py-6 shadow-md sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
        <div className="text-3xl font-bold">
          <Link href="/" className="flex items-center gap-3">
            <Logo className="w-14" />
            <span>MemLeak</span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Search"
            className="cursor-pointer rounded-md p-2 transition-colors hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
          >
            <Search className="size-5" />
          </button>

          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="cursor-pointer rounded-md p-2 transition-colors hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 md:hidden"
          >
            <Menu className="size-5" />
          </button>

          <div
            onClick={closeDrawer}
            aria-hidden={!mobileOpen}
            className={`fixed inset-0 z-40 bg-slate-950/50 transition-opacity duration-300 md:hidden ${
              mobileOpen
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          />

          <nav
            aria-label="Main navigation"
            className={`fixed inset-y-0 right-0 z-50 flex w-80 max-w-[88vw] flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out md:static md:z-auto md:w-auto md:max-w-none md:translate-x-0 md:flex-row md:items-center md:overflow-visible md:border-0 md:bg-transparent md:shadow-none md:transition-none ${
              mobileOpen ? "translate-x-0" : "translate-x-full"
            }`}
          >
            <div className="sticky top-0 mb-2 flex items-center justify-between border-b border-violet-800 bg-violet-900 p-4 text-white md:hidden">
              <div className="flex items-center gap-2">
                <Logo />
                <span>Menu</span>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={closeDrawer}
                className="cursor-pointer rounded-md p-2 transition-colors hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="size-5" />
              </button>
            </div>

            <ul className="flex flex-col gap-1 px-4 py-3 text-base md:flex-row md:items-center md:gap-1 md:p-0 lg:gap-2">
              <li>
                <Link
                  href="/"
                  onClick={closeDrawer}
                  className="flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700 md:gap-1.5 md:px-2 md:py-2 md:hover:bg-transparent"
                >
                  <MessageSquareText className="size-4" />
                  <span>Forum</span>
                </Link>
              </li>

              <li>
                <Link
                  href="/blog"
                  onClick={closeDrawer}
                  className="flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700 md:gap-1.5 md:px-2 md:py-2 md:hover:bg-transparent"
                >
                  <BookOpenText className="size-4" />
                  <span>Blog</span>
                </Link>
              </li>

              {user && (
                <li>
                  <Link
                    href="/dashboard"
                    onClick={closeDrawer}
                    className="flex items-center gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700 md:gap-1.5 md:px-2 md:py-2 md:hover:bg-transparent"
                  >
                    <MonitorActivity className="size-5" />
                    <span>Dashboard</span>
                  </Link>
                </li>
              )}

              <li>
                <DropdownButton
                  label={
                    <span className="flex items-center gap-3 md:gap-1.5">
                      <MoreHorizontal aria-hidden="true" className="size-5" />
                      <span className="md:hidden">More</span>
                    </span>
                  }
                  ariaLabel="More navigation options"
                  buttonClassName="w-full rounded-md px-3 py-2.5 text-left transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700 md:w-auto md:px-2 md:py-2 md:hover:bg-transparent"
                  inline={mobileOpen}
                  open={openDropdown === "more"}
                  onOpenChange={(open) =>
                    setOpenDropdown(open ? "more" : null)
                  }
                  onNavigate={closeDrawer}
                  items={moreItems}
                />
              </li>

              <li>
                {user ? (
                  <DropdownButton
                    label={
                      <span className="flex items-center gap-2 md:gap-1">
                        <User className="size-5" />
                        <span className="max-w-48 truncate md:max-w-36">
                          {profileLabel}
                        </span>
                      </span>
                    }
                    buttonClassName="w-full rounded-md px-3 py-2.5 text-left transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700 md:w-auto md:px-2 md:py-2 md:hover:bg-transparent"
                    inline={mobileOpen}
                    open={openDropdown === "profile"}
                    onOpenChange={(open) =>
                      setOpenDropdown(open ? "profile" : null)
                    }
                    onNavigate={closeDrawer}
                    items={profileItems}
                  />
                ) : (
                  <Link
                    href="/login"
                    onClick={closeDrawer}
                    className="block w-full rounded-md bg-violet-600 px-3 py-1.5 text-center text-white transition-colors hover:bg-violet-700 md:inline-block md:w-auto"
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
