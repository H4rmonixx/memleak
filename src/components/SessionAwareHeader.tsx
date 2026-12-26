import { Header } from "@/components/Header";
import { getCurrentUser } from "@/lib/auth/session";

export async function SessionAwareHeader() {
  const user = await getCurrentUser();

  return <Header user={user ? { name: user.name } : null} />;
}
