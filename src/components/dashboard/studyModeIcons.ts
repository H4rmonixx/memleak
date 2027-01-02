import { CalendarClock, Repeat, type LucideIcon } from "lucide-react";
import type { StudyMode } from "@/lib/study/modes";

/** Rounds repeated until learned, and reviews planned for later days. */
export const STUDY_MODE_ICONS: Record<StudyMode, LucideIcon> = {
  normal: Repeat,
  spaced_repetition: CalendarClock,
};
