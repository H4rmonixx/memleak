import { InputField, TextareaField } from "@/components/ui/Input";
import {
  MAX_SET_DESCRIPTION_LENGTH,
  MAX_SET_TITLE_LENGTH,
} from "@/lib/study/study-set-validation";

export function StudySetDetailsFields({
  title,
  description,
  autoFocus,
  appearance = "outlined",
}: {
  title?: string;
  description?: string | null;
  autoFocus?: boolean;
  appearance?: "outlined" | "quiet";
}) {
  return (
    <>
      <InputField
        appearance={appearance}
        label="Name"
        name="title"
        type="text"
        required
        maxLength={MAX_SET_TITLE_LENGTH}
        defaultValue={title}
        autoFocus={autoFocus}
      />
      <TextareaField
        appearance={appearance}
        label={
          <>
            Description{" "}
            <span className="font-normal text-slate-500">(optional)</span>
          </>
        }
        name="description"
        rows={appearance === "quiet" ? 1 : 3}
        maxLength={MAX_SET_DESCRIPTION_LENGTH}
        defaultValue={description ?? ""}
      />
    </>
  );
}
