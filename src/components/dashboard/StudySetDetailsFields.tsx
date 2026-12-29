import { InputField, TextareaField } from "@/components/ui/Input";
import {
  MAX_SET_DESCRIPTION_LENGTH,
  MAX_SET_TITLE_LENGTH,
} from "@/lib/study/study-set-validation";

export function StudySetDetailsFields({
  title,
  description,
  autoFocus,
}: {
  title?: string;
  description?: string | null;
  autoFocus?: boolean;
}) {
  return (
    <>
      <InputField
        label="Name"
        name="title"
        type="text"
        required
        maxLength={MAX_SET_TITLE_LENGTH}
        defaultValue={title}
        autoFocus={autoFocus}
      />
      <TextareaField
        label={
          <>
            Description{" "}
            <span className="font-normal text-slate-500">(optional)</span>
          </>
        }
        name="description"
        rows={3}
        maxLength={MAX_SET_DESCRIPTION_LENGTH}
        defaultValue={description ?? ""}
      />
    </>
  );
}
