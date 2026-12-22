"use client";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { categoryIcons } from "./categoryIcons";

export type Option = {
  value: string;
  label: string;
  /** Heading the option is listed under; keep options of a group together. */
  group?: string;
  /** Category id: shows its icon in its pigment. */
  cat?: string;
};

type Props = {
  options: Option[];
  value?: string;
  /** Starting value when the select keeps its own state. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-describedby"?: string;
};

// Longer lists get a search box.
const searchFrom = 10;

function Mark({ cat }: { cat?: string }) {
  const Icon = cat && categoryIcons[cat];
  return Icon ? (
    <i className="option-mark" data-cat={cat} aria-hidden="true">
      <Icon size={16} />
    </i>
  ) : null;
}

/**
 * Dropdown following the ARIA select-only combobox pattern: arrows, Home/End,
 * type-ahead, Enter and Escape work as in a native select. The list opens in
 * the top layer, so it is never clipped by, or hidden under, a <dialog>.
 */
export default function Select({
  options,
  value,
  defaultValue,
  onChange,
  name,
  id,
  className = "",
  disabled,
  ...aria
}: Props) {
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = value ?? own;
  const selected = options.find((option) => option.value === current);
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const listId = useId();

  // Browsers without the popover API lay the list over the page instead.
  const raised = useRef(false);

  function change(next: boolean) {
    // Shown before the list mounts, so that its position can be measured.
    if (next && !raised.current && layer?.showPopover) {
      layer.showPopover();
      raised.current = true;
    }
    setOpen(next);
  }
  useEffect(() => {
    if (open || !raised.current) return;
    layer?.hidePopover();
    raised.current = false;
  }, [open, layer]);
  useEffect(() => {
    if (!open) return;
    // A click on the backdrop closes the list only. It must not reach the
    // dialog, which would close too and throw away a half-filled form.
    const onClick = (event: MouseEvent) => {
      if (!isDialog(event.target)) return;
      event.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [open]);

  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Popover.Trigger
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-controls={open ? listId : undefined}
        id={id}
        className={"select " + className}
        data-on={current !== options[0]?.value || undefined}
        disabled={disabled}
        {...aria}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          change(true);
        }}
      >
        <Mark cat={selected?.cat} />
        <span>{selected?.label ?? "请选择"}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </Popover.Trigger>
      {name && <input type="hidden" name={name} value={current} />}
      <div ref={setLayer} popover="manual" className="layer" />
      <Popover.Portal container={layer}>
        <Popover.Content
          role="presentation"
          className="select-panel"
          sideOffset={6}
          align="start"
          collisionPadding={10}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => {
            // Left to the click listener above.
            if (isDialog(e.target)) e.preventDefault();
          }}
        >
          <List
            id={listId}
            label={aria["aria-label"]}
            options={options}
            current={current}
            choose={(next) => {
              setOwn(next);
              onChange?.(next);
              setOpen(false);
            }}
            close={() => setOpen(false)}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const isDialog = (target: EventTarget | null) =>
  (target as Element | null)?.nodeName === "DIALOG";

function List({
  id,
  label,
  options,
  current,
  choose,
  close,
}: {
  id: string;
  label?: string;
  options: Option[];
  current: string;
  choose: (value: string) => void;
  close: () => void;
}) {
  const searchable = options.length >= searchFrom;
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const text = query.trim().toLowerCase();
    return text
      ? options.filter(({ label, group = "" }) =>
          (group + " " + label).toLowerCase().includes(text),
        )
      : options;
  }, [options, query]);
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      options.findIndex((option) => option.value === current),
    ),
  );
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const optionId = (index: number) => id + "-" + index;

  /** Scrolls the list alone: scrollIntoView would move the page as well. */
  function reveal(index: number, center = false) {
    const box = list.current;
    const item = box?.querySelector<HTMLElement>(`[data-index="${index}"]`);
    if (!box || !item) return;
    const { offsetTop: top, offsetHeight: height } = item;
    const room = box.clientHeight - height;
    // Leaves a group heading above the option visible.
    const first = top - 32;
    const last = top - room + 6;
    if (center) box.scrollTop = top - room / 2;
    else if (box.scrollTop > first) box.scrollTop = first;
    else if (box.scrollTop < last) box.scrollTop = last;
  }
  function move(index: number) {
    if (!shown.length) return;
    const next = Math.min(shown.length - 1, Math.max(0, index));
    setActive(next);
    reveal(next);
  }
  useEffect(() => {
    // Touch keyboards would cover the list: leave the search box alone there.
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const input = root.current?.querySelector("input");
    (input && !touch ? input : list.current)?.focus({ preventScroll: true });
    // Once the list has been placed, which settles its height.
    const frame = requestAnimationFrame(() => reveal(active, true));
    return () => cancelAnimationFrame(frame);
    // Only once, when the list opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onKeyDown(event: React.KeyboardEvent) {
    // Keys that pick a word in an input method are not ours.
    if (event.nativeEvent.isComposing) return;
    const inInput = event.target instanceof HTMLInputElement;
    const steps: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      PageDown: active + 8,
      PageUp: active - 8,
      ...(!inInput && { Home: 0, End: shown.length - 1 }),
    };
    if (event.key in steps) move(steps[event.key]);
    else if (event.key === "Enter" || (event.key === " " && !inInput)) {
      if (shown[active]) choose(shown[active].value);
    } else if (event.key === "Tab") close();
    else if (
      !inInput &&
      event.key.length === 1 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      const now = event.timeStamp;
      const fresh = now - typed.current.at > 700;
      typed.current = {
        text: (fresh ? "" : typed.current.text) + event.key.toLowerCase(),
        at: now,
      };
      const found = shown.findIndex((option) =>
        option.label.toLowerCase().startsWith(typed.current.text),
      );
      if (found >= 0) move(found);
    } else return;
    event.preventDefault();
  }

  const activeId = shown.length ? optionId(active) : undefined;
  return (
    <div ref={root} onKeyDown={onKeyDown}>
      {searchable && (
        <label className="select-search">
          <Search size={15} aria-hidden="true" />
          <input
            role="combobox"
            aria-expanded="true"
            aria-controls={id}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            aria-label={"搜索" + (label ?? "选项")}
            placeholder="搜索"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
          />
        </label>
      )}
      <div
        ref={list}
        id={id}
        role="listbox"
        aria-label={label}
        tabIndex={-1}
        className="select-list"
        aria-activedescendant={activeId}
      >
        {shown.map((option, index) => (
          <div key={option.value} role="presentation">
            {option.group && option.group !== shown[index - 1]?.group && (
              <p className="select-group" role="presentation">
                {option.group}
              </p>
            )}
            <div
              id={optionId(index)}
              role="option"
              aria-selected={option.value === current}
              aria-label={
                option.group ? option.group + " " + option.label : undefined
              }
              data-index={index}
              data-active={index === active || undefined}
              onPointerMove={() => setActive(index)}
              onClick={() => choose(option.value)}
            >
              <Mark cat={option.cat} />
              <span>{option.label}</span>
              {option.value === current && <Check size={16} />}
            </div>
          </div>
        ))}
        {!shown.length && <p className="select-none">没有匹配的选项</p>}
      </div>
    </div>
  );
}
