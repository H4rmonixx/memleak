import {
  SessionPage,
  type SessionPageProps,
} from "@/components/study/SessionPage";

export default function MultipleChoicePage(props: SessionPageProps) {
  return <SessionPage {...props} game="multiple_choice" />;
}
