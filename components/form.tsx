"use client";
import { Eye, EyeOff, Minus, Plus, Search, X } from "lucide-react";
import {
  cloneElement,
  createContext,
  useContext,
  useId,
  useRef,
  useState,
} from "react";

type Control = HTMLInputElement | HTMLTextAreaElement;
const Errors = createContext<Record<string, string>>({});

/** Message for a control that fails its HTML constraints, "" if it passes. */
export function problem(control: Control): string {
  if (!control.willValidate || control.validity.valid) return "";
  const { validity, type } = control;
  const label = control.dataset.label ?? "这一项";
  if (validity.valueMissing) return "请填写" + label;
  if (validity.typeMismatch)
    return type === "email"
      ? "邮箱格式不正确"
      : "请填写完整网址，以 https:// 开头";
  if (validity.tooShort) return `${label}至少 ${control.minLength} 个字`;
  if (validity.badInput) return "请填写数字";
  if (validity.stepMismatch) return "请填写整数";
  if (validity.rangeUnderflow || validity.rangeOverflow)
    return "超出允许的范围";
  return control.dataset.invalid ?? label + "格式不正确";
}

const isControl = (element: unknown): element is Control =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

/**
 * Form that reports problems next to the fields instead of in browser
 * bubbles. `onSubmit` runs only when every field passes its constraints.
 */
export function Form({
  onSubmit,
  children,
  className = "form",
}: {
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
  className?: string;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <form
      className={className}
      noValidate
      onSubmit={(event) => {
        const failed = Array.from(event.currentTarget.elements)
          .filter(isControl)
          .filter((control) => control.name && problem(control));
        setErrors(Object.fromEntries(failed.map((c) => [c.name, problem(c)])));
        if (failed.length) {
          event.preventDefault();
          failed[0].focus();
        } else onSubmit(event);
      }}
      onInput={({ target }) => {
        // A reported problem goes away as soon as it is solved.
        if (isControl(target) && errors[target.name])
          setErrors({ ...errors, [target.name]: problem(target) });
      }}
    >
      <Errors.Provider value={errors}>{children}</Errors.Provider>
    </form>
  );
}

type ControlProps = {
  id?: string;
  name?: string;
  value?: unknown;
  defaultValue?: unknown;
  maxLength?: number;
  "data-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

/** Label, control, hint and problem of one form entry. */
export function Field({
  label,
  optional,
  count,
  hint,
  children,
}: {
  label: string;
  optional?: boolean;
  /** Shows the typed length against the control's maxLength. */
  count?: boolean;
  hint?: React.ReactNode;
  children: React.ReactElement<ControlProps>;
}) {
  const id = useId();
  const { name = "", maxLength, value, defaultValue } = children.props;
  const error = useContext(Errors)[name];
  const [typed, setTyped] = useState<number>();
  const length =
    value === undefined
      ? (typed ?? String(defaultValue ?? "").length)
      : String(value).length;
  const notes = [hint && id + "-hint", error && id + "-error"].filter(Boolean);
  return (
    <div
      className="field"
      onInput={({ target }) => {
        if (count && isControl(target)) setTyped(target.value.length);
      }}
    >
      <label htmlFor={id}>
        {label}
        {optional && <small>可选</small>}
        {count && maxLength && (
          <span className="field-count" aria-hidden="true">
            {length} / {maxLength}
          </span>
        )}
      </label>
      {cloneElement(children, {
        id,
        // Read by problem(); components that are not inputs ignore it.
        "data-label": label,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": notes.join(" ") || undefined,
      })}
      {error && (
        <p className="field-error" id={id + "-error"} role="alert">
          {error}
        </p>
      )}
      {hint && (
        <p className="field-hint" id={id + "-hint"}>
          {hint}
        </p>
      )}
    </div>
  );
}

type InputProps = React.ComponentProps<"input">;

export function PasswordInput(props: InputProps) {
  const [shown, setShown] = useState(false);
  return (
    <span className="input-group">
      <input {...props} type={shown ? "text" : "password"} />
      <button
        type="button"
        className="icon"
        aria-label={shown ? "隐藏密码" : "显示密码"}
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
      >
        {shown ? <EyeOff /> : <Eye />}
      </button>
    </span>
  );
}

/** Number box with steppers that are large enough to hit. */
export function NumberInput(props: InputProps) {
  const input = useRef<HTMLInputElement>(null);
  function step(up: boolean) {
    if (up) input.current?.stepUp();
    else input.current?.stepDown();
    input.current?.dispatchEvent(new Event("input", { bubbles: true }));
  }
  // The arrow keys already step: the buttons stay out of the tab order.
  return (
    <span className="input-group stepper">
      <button
        type="button"
        className="icon"
        tabIndex={-1}
        aria-label="减少"
        onClick={() => step(false)}
      >
        <Minus />
      </button>
      <input {...props} ref={input} type="number" />
      <button
        type="button"
        className="icon"
        tabIndex={-1}
        aria-label="增加"
        onClick={() => step(true)}
      >
        <Plus />
      </button>
    </span>
  );
}

export function Checkbox({
  indeterminate = false,
  ...props
}: InputProps & { indeterminate?: boolean }) {
  return (
    <input
      {...props}
      type="checkbox"
      className="checkbox"
      ref={(element) => {
        if (element) element.indeterminate = indeterminate;
      }}
    />
  );
}

/** Setting that applies at once, or a yes/no property. */
export function Switch({
  label,
  hint,
  ...props
}: InputProps & { label: string; hint?: string }) {
  return (
    <label className="switch-row">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input {...props} type="checkbox" role="switch" className="switch" />
    </label>
  );
}

/** Filter box of a page or panel. */
export function SearchField({
  label,
  placeholder = label,
  value,
  onChange,
  slash = false,
}: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  /** Focused by the "/" key (components/PaletteHost.tsx). */
  slash?: boolean;
}) {
  return (
    <label className="filter">
      <Search size={18} />
      <input
        data-slash={slash ? "" : undefined}
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value ? (
        <button type="button" aria-label="清空" onClick={() => onChange("")}>
          <X size={16} />
        </button>
      ) : (
        slash && <kbd aria-hidden="true">/</kbd>
      )}
    </label>
  );
}
