import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";

const CONTROL_STYLES =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

type FieldProps = {
  label: ReactNode;
  /** Classes for the wrapping label, e.g. to span grid columns. */
  className?: string;
};

function Field({
  label,
  className = "",
  children,
}: FieldProps & { children: ReactNode }) {
  return (
    <label className={`block text-sm font-medium text-slate-800 ${className}`}>
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${CONTROL_STYLES} ${className}`} {...props} />;
}

export function InputField({
  label,
  className,
  ...inputProps
}: InputHTMLAttributes<HTMLInputElement> & FieldProps) {
  return (
    <Field label={label} className={className}>
      <Input {...inputProps} />
    </Field>
  );
}

export function TextareaField({
  label,
  className,
  ...textareaProps
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps) {
  return (
    <Field label={label} className={className}>
      <textarea className={`${CONTROL_STYLES} resize-y`} {...textareaProps} />
    </Field>
  );
}
