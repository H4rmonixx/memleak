import { Suspense, type ReactNode } from "react";
import { Header } from "@/components/Header";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<Header user={null} />}>
        <Header />
      </Suspense>
      {children}
    </>
  );
}
