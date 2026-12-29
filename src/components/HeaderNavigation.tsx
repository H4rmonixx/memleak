"use client";

import { useState } from "react";
import {
  FileText,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Newspaper,
  Search,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import {
  DropdownButton,
  type DropdownButtonItem,
} from "@/components/DropdownButton";
import { Logo } from "@/components/Logo";
import { useEscapeKey } from "@/hooks/useEscapeKey";

export type HeaderUser = {
  name: string | null;
};

const primaryLinks = [
  {
    id: "news",
    label: "News",
    href: "/news",
    icon: <Newspaper aria-hidden="true" className="size-4" />,
  },
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard aria-hidden="true" className="size-4" />,
  },
];

const exampleLinks = [
  { id: "example-1", label: "Example 1", href: "/example-1" },
  { id: "example-2", label: "Example 2", href: "/example-2" },
  { id: "example-3", label: "Example 3", href: "/example-3" },
];

export function HeaderNavigation({ user }: { user: HeaderUser | null }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktopProfileDropdownOpen, setDesktopProfileDropdownOpen] =
    useState(false);
  const [mobileProfileDropdownOpen, setMobileProfileDropdownOpen] =
    useState(false);
  const profileLabel = user?.name || "Profile";
  const profileItems: DropdownButtonItem[] = user
    ? [
        {
          id: "my-profile",
          label: "My profile",
          href: "/profile",
          icon: <User className="size-4" />,
        },
        {
          id: "logout",
          label: "Log out",
          action: logoutAction,
          icon: <LogOut className="size-4" />,
        },
      ]
    : [
        {
          id: "login",
          label: "Log in",
          href: "/login",
          icon: <LogIn className="size-4" />,
        },
      ];

  useEscapeKey(() => {
    setDrawerOpen(false);
    setDesktopProfileDropdownOpen(false);
    setMobileProfileDropdownOpen(false);
  }, drawerOpen);

  function closeDrawer() {
    setDrawerOpen(false);
    setMobileProfileDropdownOpen(false);
  }

  function renderPrimaryLinks(className: string) {
    return primaryLinks.map((item) => (
      <li key={item.id}>
        <Link
          href={item.href}
          onClick={closeDrawer}
          className={className}
        >
          {item.icon}
          <span>{item.label}</span>
        </Link>
      </li>
    ));
  }

  return (
    <header className="relative z-30 bg-white px-4 py-5 sm:px-6 lg:px-8">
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
            title="Search"
            className="cursor-pointer rounded-md p-2 transition-colors hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
          >
            <Search aria-hidden="true" className="size-5" />
          </button>

          <nav aria-label="Main navigation" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {renderPrimaryLinks(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700",
              )}
              <li>
                <ProfileDropdown
                  label={profileLabel}
                  items={profileItems}
                  open={desktopProfileDropdownOpen}
                  onOpenChange={setDesktopProfileDropdownOpen}
                  onNavigate={closeDrawer}
                />
              </li>
            </ul>
          </nav>

          <button
            type="button"
            aria-label="Open menu"
            aria-controls="header-menu-drawer"
            aria-expanded={drawerOpen}
            onClick={() => {
              setDesktopProfileDropdownOpen(false);
              setDrawerOpen(true);
            }}
            className="cursor-pointer rounded-md p-2 transition-colors hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>

      <>
        <div
          aria-hidden="true"
          onClick={closeDrawer}
          className={`fixed inset-0 z-40 bg-slate-950/50 transition-opacity duration-300 motion-reduce:transition-none ${
            drawerOpen
              ? "pointer-events-auto opacity-100"
              : "pointer-events-none opacity-0"
          }`}
        />
        <aside
          id="header-menu-drawer"
          role="dialog"
          aria-modal={drawerOpen}
          aria-hidden={!drawerOpen}
          aria-labelledby="header-menu-title"
          inert={!drawerOpen}
          className={`fixed inset-y-0 right-0 z-50 flex w-80 max-w-[88vw] flex-col overflow-y-auto bg-white shadow-2xl transition-[translate] duration-300 ease-out motion-reduce:transition-none ${
            drawerOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
            <div className="flex items-center justify-between border-b border-violet-800 bg-violet-900 p-4 text-white">
              <div className="flex items-center gap-2">
                <Logo className="w-12" />
                <h2 id="header-menu-title" className="font-semibold">
                  Menu
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={closeDrawer}
                className="cursor-pointer rounded-md p-2 transition-colors hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <nav aria-label="Menu navigation" className="p-4">
              <div className="md:hidden">
                <ul className="flex flex-col gap-1">
                  {renderPrimaryLinks(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-slate-800 transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700",
                  )}
                  <li>
                    <ProfileDropdown
                      label={profileLabel}
                      items={profileItems}
                      open={mobileProfileDropdownOpen}
                      onOpenChange={setMobileProfileDropdownOpen}
                      onNavigate={closeDrawer}
                      inline
                    />
                  </li>
                </ul>
              </div>

              <div className="my-4 border-t border-slate-200 pt-4 md:my-0 md:border-t-0 md:pt-0">
                <h3 className="px-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Examples
                </h3>
                <ul className="mt-2 flex flex-col gap-1">
                  {exampleLinks.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={closeDrawer}
                        className="flex items-center gap-3 rounded-md px-3 py-2.5 text-slate-800 transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700"
                      >
                        <FileText
                          aria-hidden="true"
                          className="size-4 text-slate-500"
                        />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
        </aside>
      </>
    </header>
  );
}

function ProfileDropdown({
  label,
  items,
  open,
  onOpenChange,
  onNavigate,
  inline = false,
}: {
  label: string;
  items: DropdownButtonItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: () => void;
  inline?: boolean;
}) {
  return (
    <DropdownButton
      label={
        <span className="flex min-w-0 items-center gap-2">
          <User aria-hidden="true" className="size-5 shrink-0" />
          <span className="max-w-48 truncate">{label}</span>
        </span>
      }
      ariaLabel="Profile menu"
      buttonClassName={`rounded-md px-3 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-700 ${
        open ? "bg-violet-50" : ""
      } ${
        inline ? "w-full" : "md:w-auto"
      }`}
      menuClassName={
        inline
          ? "mt-2 flex flex-col gap-1 border-violet-200 border rounded-md"
          : undefined
      }
      itemClassName="text-slate-800"
      inline={inline}
      open={open}
      onOpenChange={onOpenChange}
      onNavigate={onNavigate}
      items={items}
    />
  );
}
