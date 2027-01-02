import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";

export function BackToDashboardLink({
  variant = "primary",
}: {
  variant?: "primary" | "secondary";
}) {
  return (
    <Link href="/dashboard" className={buttonStyles({ variant })}>
      Back to dashboard
    </Link>
  );
}
