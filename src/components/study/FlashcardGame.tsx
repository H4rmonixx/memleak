"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BackToDashboardLink } from "@/components/study/BackToDashboardLink";
import { Flashcard } from "@/components/study/Flashcard";
import { EmptyStudySetMessage } from "@/components/study/StudyMessage";
import {
  STUDY_ACTION_STYLES,
  StudyPanel,
} from "@/components/study/StudyPanel";
import type { StudyCard } from "@/components/study/types";
import { Button } from "@/components/ui/Button";
import { useStudyShortcuts } from "@/hooks/useStudyShortcuts";
import { questionSide, type Direction } from "@/lib/study/games";

/** Browses all flashcards of a set; used by FSRS sessions for now. */
export function FlashcardGame({
  flashcards,
  sessionId,
  direction,
}: {
  flashcards: StudyCard[];
  sessionId: number;
  direction: Direction;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  function moveToCard(index: number) {
    if (index >= 0 && index < flashcards.length) {
      setCurrentIndex(index);
      setShowAnswer(false);
    }
  }

  useStudyShortcuts({
    " ": () => setShowAnswer((visible) => !visible),
    ArrowLeft: () => moveToCard(currentIndex - 1),
    ArrowRight: () => moveToCard(currentIndex + 1),
  });

  const flashcard = flashcards[currentIndex];
  if (!flashcard) {
    return <EmptyStudySetMessage backLink={<BackToDashboardLink />} />;
  }

  return (
    <StudyPanel
      label="FSRS review"
      value={currentIndex + 1}
      total={flashcards.length}
      cardsBelow={flashcards.length - currentIndex - 1}
      actions={
        <>
          <Button
            variant="secondary"
            onClick={() => moveToCard(currentIndex - 1)}
            disabled={currentIndex === 0}
            className={STUDY_ACTION_STYLES}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Previous
          </Button>
          <Button
            onClick={() => moveToCard(currentIndex + 1)}
            disabled={currentIndex === flashcards.length - 1}
            className={STUDY_ACTION_STYLES}
          >
            Next
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </>
      }
    >
      <Flashcard
        card={flashcard}
        question={questionSide(direction, sessionId, flashcard.id)}
        showAnswer={showAnswer}
        onToggle={() => setShowAnswer((visible) => !visible)}
      />
    </StudyPanel>
  );
}
