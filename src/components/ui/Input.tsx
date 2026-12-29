import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";

const CONTROL_STYLES =
  "w-full text-slate-950 outline-none transition placeholder:text-slate-400";

const APPEARANCES = {
  outlined: {
    field: "text-sm font-medium text-slate-800",
    label: "mb-1.5",
    control:
      "rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-violet-500 focus:ring-4 focus:ring-violet-100",
    textarea: "block resize-y field-sizing-content",
    verticalSpace: "1.375rem",
  },
  /** Only an underline; for pages with many fields. */
  quiet: {
    field: "",
    label: "text-xs font-medium text-slate-500",
    control:
      "border-b border-slate-300 bg-transparent py-2 text-base hover:border-slate-400 focus:border-violet-700 focus:shadow-[0_1px_0_0_var(--color-violet-700)]",
    textarea: "block resize-none field-sizing-content",
    verticalSpace: "1.0625rem",
  },
} as const;

type Appearance = keyof typeof APPEARANCES;

type FieldProps = {
  label: ReactNode;
  /** Classes for the wrapping label, e.g. to span grid columns. */
  className?: string;
  appearance?: Appearance;
};

function Field({
  label,
  appearance = "outlined",
  className = "",
  children,
}: FieldProps & { children: ReactNode }) {
  return (
    <label className={`block ${APPEARANCES[appearance].field} ${className}`}>
      <span className={`block ${APPEARANCES[appearance].label}`}>{label}</span>
      {children}
    </label>
  );
}

export function Input({
  className = "",
  appearance = "outlined",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { appearance?: Appearance }) {
  return (
    <input
      className={`${CONTROL_STYLES} ${APPEARANCES[appearance].control} ${className}`}
      {...props}
    />
  );
}

export function InputField({
  label,
  className,
  appearance,
  ...inputProps
}: InputHTMLAttributes<HTMLInputElement> & FieldProps) {
  return (
    <Field label={label} className={className} appearance={appearance}>
      <Input appearance={appearance} {...inputProps} />
    </Field>
  );
}

export function TextareaField({
  label,
  className,
  appearance = "outlined",
  rows = 2,
  ...textareaProps
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps) {
  const { control, textarea, verticalSpace } = APPEARANCES[appearance];

  return (
    <Field label={label} className={className} appearance={appearance}>
      <textarea
        className={`${CONTROL_STYLES} ${control} ${textarea}`}
        rows={rows}
        // The field grows with its text, starting from the given rows.
        style={{ minHeight: `calc(${rows}lh + ${verticalSpace})` }}
        {...textareaProps}
      />
    </Field>
  );
}
