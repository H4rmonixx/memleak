"use client";

import {
  ArrowRight,
  BookOpenCheck,
  Clock,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type { ReactNode } from "react";
import { Slider } from "@/components/Slider";

const actionClassName =
  "mt-6 inline-flex cursor-pointer items-center gap-2 rounded-md bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700";

export function DashboardHero() {
  const slides = [
    <HeroSlide
      key="study-modes"
      eyebrow="Explore study modes"
      title="Choose the right mode for you"
      description="Normal mode gives you flexibility, while FSRS schedules reviews over time. Choose a mode when you start a session."
      action={
        <a href="#study-set-collections" className={actionClassName}>
          Browse study sets
          <ArrowRight aria-hidden="true" className="size-4" />
        </a>
      }
      sideContent={
        <div
          role="group"
          aria-label="Study mode comparison"
          className="grid w-full grid-cols-2 gap-3"
        >
          <StudyModeCard
            icon={<BookOpenCheck aria-hidden="true" className="size-5" />}
            title="Normal"
            description="Study in any order and at your own pace."
          />
          <StudyModeCard
            icon={<RefreshCw aria-hidden="true" className="size-5" />}
            title="FSRS"
            description="Reviews spaced out over time."
          />
        </div>
      }
    />,
    <HeroSlide
      key="daily-learning"
      eyebrow="Start with a few minutes"
      title="Make time to study every day"
      description="You don't need a long session. Open a set and review a few flashcards—even a short study break is a great start."
      action={
        <a href="#study-set-collections" className={actionClassName}>
          Choose a set for today
          <ArrowRight aria-hidden="true" className="size-4" />
        </a>
      }
      sideContent={<DailyLearningCard />}
    />,
  ];

  return (
    <Slider
      ariaLabel="Dashboard highlights"
      slides={slides}
      autoPlayIntervalMs={6000}
      className="w-full"
    />
  );
}

function HeroSlide({
  eyebrow,
  title,
  description,
  action,
  sideContent,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action: ReactNode;
  sideContent: ReactNode;
}) {
  return (
    <div className="relative isolate flex min-h-64 items-center overflow-hidden rounded-xl border border-violet-200 bg-white/85 px-6 pt-8 pb-14 shadow-sm sm:px-9 sm:pt-10 sm:pb-14 lg:min-h-72">
      <div className="relative z-10 max-w-xl md:max-w-[45%]">
        <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
          {eyebrow}
        </p>
        <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          {title}
        </h2>
        <p className="mt-3 max-w-lg text-sm leading-6 text-slate-600 sm:text-base">
          {description}
        </p>
        {action}
      </div>
      <div className="absolute inset-y-0 right-5 hidden w-[46%] max-w-[34rem] items-center md:flex">
        {sideContent}
      </div>
    </div>
  );
}

function StudyModeCard({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col justify-center rounded-lg border border-violet-100 bg-violet-50/80 p-4 shadow-sm">
      <div className="mb-4 flex size-10 items-center justify-center rounded-md bg-violet-100 text-violet-700">
        {icon}
      </div>
      <h3 className="font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm leading-5 text-slate-600">{description}</p>
    </div>
  );
}

function DailyLearningCard() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-sm"
    >
      <div className="absolute inset-2 rotate-3 rounded-lg bg-violet-300/60" />
      <div className="relative rounded-lg border border-violet-100 bg-white/90 p-6 shadow-sm">
        <div className="flex size-12 items-center justify-center rounded-md bg-violet-100 text-violet-700">
          <Clock aria-hidden="true" className="size-6" />
        </div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-violet-700">
          A great start
        </p>
        <p className="mt-1 text-2xl font-bold text-slate-950">A few minutes</p>
        <p className="mt-1 text-sm text-slate-600">of daily learning</p>
        <Sparkles
          aria-hidden="true"
          className="absolute right-6 top-6 size-5 text-violet-500"
        />
      </div>
    </div>
  );
}
