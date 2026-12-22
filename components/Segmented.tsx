"use client";
import * as m from "motion/react-m";
import { useId } from "react";

/** Row of toggle buttons whose highlight slides to the selected one. */
export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
}: {
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  const id = useId();
  return (
    <m.div
      layoutScroll
      className={"segmented " + className}
      role="group"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.value === value && (
            <m.i className="thumb" layoutId={id} aria-hidden="true" />
          )}
          <span>{option.label}</span>
        </button>
      ))}
    </m.div>
  );
}
