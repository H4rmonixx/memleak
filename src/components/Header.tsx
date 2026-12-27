import { getCurrentUser } from "@/lib/auth/session";
import { HeaderNavigation } from "@/components/HeaderNavigation";
import type { HeaderUser } from "@/components/HeaderNavigation";

export async function Header({
  user: initialUser,
}: {
  user?: HeaderUser | null;
} = {}) {
  const user =
    initialUser === undefined ? await getCurrentUser() : initialUser;

  return (
    <HeaderNavigation user={user ? { name: user.name ?? null } : null} />
  );
}
