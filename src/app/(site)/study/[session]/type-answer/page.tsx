import {
  SessionPage,
  type SessionPageProps,
} from "@/components/study/SessionPage";

export default function TypeAnswerPage(props: SessionPageProps) {
  return <SessionPage {...props} game="type_answer" />;
}
