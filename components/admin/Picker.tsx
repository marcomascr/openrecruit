"use client";

import { useEffect, useId, useRef, useState } from "react";

export type Option = { value: string; label: string; /** Shown in gray after the label, such as a count. */ detail?: string; group?: string };

type Props = {
  id?: string;
  /** What it chooses, for screen readers. */
  label: string;
  options: Option[];
  /** The chosen value, or several. "" is the option for not choosing. */
  value: string | string[];
  onChange: (value: string) => void;
  /** Shown instead of the option for "", such as "License". */
  empty?: string;
  className?: string;
};

/** A dropdown that looks the same in every browser. The keyboard stays on the button, as it does with a built-in one. */
export function Picker({ id, label, options, value, onChange, empty, className = "" }: Props) {
  const list = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  /** Where the menu goes while it is open. */
  const [place, setPlace] = useState<React.CSSProperties | null>(null);
  const [active, setActive] = useState(0);

  const open = place !== null;
  const multiple = Array.isArray(value);
  const chosen = multiple ? value : [value];
  const isChosen = (o: Option) => (multiple && !chosen.length ? o.value === "" : chosen.includes(o.value));
  const current = options.filter((o) => o.value !== "" && chosen.includes(o.value));
  const text = current.length > 1 ? `${empty ?? label} (${current.length})` : (current[0]?.label ?? empty ?? options.find(isChosen)?.label);

  function show() {
    const box = button.current!.getBoundingClientRect();
    const below = window.innerHeight - box.bottom - 16;
    const above = box.top - 16;
    const up = below < 240 && above > below;
    button.current!.focus(); // Safari doesn't do this on a click
    setActive(Math.max(0, options.findIndex(isChosen)));
    setPlace({
      ...(up ? { bottom: window.innerHeight - box.top + 4 } : { top: box.bottom + 4 }),
      ...(box.left > window.innerWidth / 2 ? { right: document.documentElement.clientWidth - box.right } : { left: box.left }),
      minWidth: box.width,
      maxHeight: Math.min(384, up ? above : below),
    });
  }
  const close = () => setPlace(null);

  function choose(option: Option | undefined) {
    if (!option) return;
    if (!multiple || option.value === "") close();
    if (multiple ? option.value !== "" || chosen.length : option.value !== value) onChange(option.value);
  }

  useEffect(() => {
    if (!open) return;
    menu.current?.showPopover(); // Puts it above everything, even inside a list that scrolls
    const away = (event: Event) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !button.current?.contains(target)) setPlace(null);
    };
    const resized = () => setPlace(null);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("scroll", away, true);
    window.addEventListener("resize", resized);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("scroll", away, true);
      window.removeEventListener("resize", resized);
    };
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${list}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, list]);

  function onKeyDown(event: React.KeyboardEvent) {
    const { key } = event;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const typing = typed.current.text !== "" && event.timeStamp - typed.current.at < 700;
    if (key.length === 1 && (key !== " " || typing)) {
      const search = (typing ? typed.current.text : "") + key.toLowerCase();
      typed.current = { text: search, at: event.timeStamp };
      const found = options.findIndex((o) => o.label.toLowerCase().startsWith(search));
      if (!open) show();
      if (found >= 0) setActive(found);
    } else if (key === "Enter" || key === " ") {
      if (open) choose(options[active]);
      else show();
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      if (!open) show();
      else setActive(Math.min(options.length - 1, Math.max(0, active + (key === "ArrowDown" ? 1 : -1))));
    } else if (open && key === "Home") setActive(0);
    else if (open && key === "End") setActive(options.length - 1);
    else if (open && key === "Escape") {
      event.stopPropagation();
      close();
    } else return;
    event.preventDefault();
  }

  const row = (o: Option, i: number) => (
    <div
      key={o.value}
      id={`${list}-${i}`}
      role="option"
      aria-selected={isChosen(o)}
      data-value={o.value}
      onClick={() => choose(o)}
      onPointerMove={() => active !== i && setActive(i)}
      className={`flex min-h-10 cursor-pointer items-center gap-3 px-3 lg:min-h-8 ${i === active ? "bg-paper" : ""} ${isChosen(o) ? "font-medium" : ""}`}
    >
      <span className="min-w-0 grow truncate">{o.label}</span>
      {o.detail && <span className="font-normal text-muted tabular-nums">{o.detail}</span>}
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={`size-3.5 shrink-0 ${isChosen(o) ? "" : "invisible"}`}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
    </div>
  );
  const groups = [...new Set(options.map((o) => o.group))];

  return (
    <>
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? list : undefined}
        aria-activedescendant={open ? `${list}-${active}` : undefined}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
        onKeyUp={(event) => event.key === " " && event.preventDefault()}
        onBlur={close}
        className={`inline-flex min-h-9 min-w-0 cursor-pointer items-center justify-between gap-1.5 border bg-white px-2.5 text-left text-[0.8125rem] text-black transition-colors hover:border-black ${open || (empty && current.length) ? "border-black" : "border-[#767676]"} ${empty && current.length ? "font-medium" : ""} ${className}`}
      >
        <span className="truncate">{text}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`size-3.5 shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}><path d="m5 9 7 7 7-7" /></svg>
      </button>
      {open && (
        <div
          ref={menu}
          id={list}
          popover="manual"
          role="listbox"
          aria-label={label}
          aria-multiselectable={multiple || undefined}
          onMouseDown={(event) => event.preventDefault()}
          style={place}
          className="fixed inset-auto m-0 max-w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain border border-black bg-white py-1 text-[0.8125rem] font-normal text-black shadow-lg"
        >
          {groups.map((group) => {
            const rows = options.map((o, i) => (o.group === group ? row(o, i) : null));
            return group ? (
              <div key={group} role="group" aria-label={group} className="mt-1 border-t border-line pt-1">
                <p aria-hidden="true" className="px-3 py-1.5 text-xs text-muted">{group}</p>
                {rows}
              </div>
            ) : rows;
          })}
        </div>
      )}
    </>
  );
}
