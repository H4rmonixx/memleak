import { Suspense, type ReactNode } from "react";
import { Header } from "@/components/Header";
import { SessionAwareHeader } from "@/components/SessionAwareHeader";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<Header />}>
        <SessionAwareHeader />
      </Suspense>
      {children}
    </>
  );
}
