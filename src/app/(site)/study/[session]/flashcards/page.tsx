import {
  SessionPage,
  type SessionPageProps,
} from "@/components/study/SessionPage";

export default function FlashcardsPage(props: SessionPageProps) {
  return <SessionPage {...props} game="flashcards" />;
}
