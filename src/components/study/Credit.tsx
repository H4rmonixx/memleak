import { REQUIRED_CREDIT } from "@/lib/study/normal-session";

/** Dots: how close the item is to being learned. */
export function Credit({ value }: { value: number }) {
  return (
    <div
      role="img"
      aria-label={`${value} of ${REQUIRED_CREDIT} points`}
      title={`${value} of ${REQUIRED_CREDIT} points`}
      className="flex w-fit gap-1.5"
    >
      {Array.from({ length: REQUIRED_CREDIT }, (_, index) => (
        <span
          key={index}
          className={`size-3 rounded-full border ${
            index < value
              ? "border-violet-600 bg-violet-600"
              : "border-slate-300 bg-white"
          }`}
        />
      ))}
    </div>
  );
}
