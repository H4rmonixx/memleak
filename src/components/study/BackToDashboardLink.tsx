import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";

export function BackToDashboardLink() {
  return (
    <Link href="/dashboard" className={buttonStyles()}>
      Back to dashboard
    </Link>
  );
}
