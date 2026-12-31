import { LogIn, LogOut, User } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import type { DropdownButtonItem } from "@/components/DropdownButton";
import { HeaderNavigation } from "@/components/HeaderNavigation";
import { getCurrentUser } from "@/lib/auth/session";

/** Not async: the header is shown before the user is loaded. */
export function Header() {
  const user = getCurrentUser();

  return (
    <HeaderNavigation
      profileLabel={loadProfileLabel(user)}
      profileItems={loadProfileItems(user)}
    />
  );
}

type LoadingUser = ReturnType<typeof getCurrentUser>;

async function loadProfileLabel(user: LoadingUser) {
  return (await user)?.name || "Profile";
}

async function loadProfileItems(
  user: LoadingUser,
): Promise<DropdownButtonItem[]> {
  if (!(await user)) {
    return [
      {
        id: "login",
        label: "Log in",
        href: "/login",
        icon: <LogIn className="size-4" />,
      },
    ];
  }

  return [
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
  ];
}
