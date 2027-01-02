"use client";

import { Logo } from "@/components/Logo";
import { buttonStyles } from "@/components/ui/Button";

/** Any unexpected error, e.g. the database stopped while a page was loading. */
export default function ErrorPage() {
  return (
    <main className="grid flex-1 place-items-center bg-white px-4 py-10">
      <div className="max-w-lg text-center">
        <Logo className="mx-auto w-14" />
        <h1 className="mt-8 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          Something went wrong
        </h1>
        <p className="mt-3 text-slate-600">
          This page could not be loaded. Please try again.
        </p>
        {/* An empty address loads the whole page again. */}
        <a href="" className={buttonStyles({ className: "mt-8" })}>
          Try again
        </a>
      </div>
    </main>
  );
}
