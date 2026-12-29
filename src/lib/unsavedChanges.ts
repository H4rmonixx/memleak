/**
 * Tells whether a form holds something that was not saved. Compares the fields
 * with their initial values, so undoing an edit by hand counts as no change.
 *
 * After a failed save the typed values become the initial ones; such a form
 * must be marked with the `data-unsaved` attribute.
 */
export function hasUnsavedChanges(form: HTMLFormElement) {
  return (
    form.dataset.unsaved !== undefined ||
    [...form.elements].some((field) => {
      if (field instanceof HTMLTextAreaElement) {
        return field.value !== field.defaultValue;
      }
      if (field instanceof HTMLInputElement) {
        if (field.type === "file") {
          return Boolean(field.files?.length);
        }
        // A hidden field has no edited state; this one is added on removal.
        return field.type === "hidden"
          ? field.name.startsWith("remove")
          : field.value !== field.defaultValue;
      }
      return false;
    })
  );
}
