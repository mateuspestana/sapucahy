// Status chip with a keyboard-friendly menu rendered in the top layer
// (Popover API), so it is never clipped by boards or scrolling tables.
import React, { useId, useLayoutEffect, useRef } from "react";
import { ChevronDown, Check } from "lucide-react";
import { status, statusKey } from "./lib";
import { tr } from "./i18n";

export function StatusDot({ value }) {
  return <i className={"dot st-" + statusKey(value)} aria-hidden="true" />;
}

export function StatusMenu({
  value,
  label,
  onChange,
  disabled = false,
  compact = false,
}: any) {
  const id = useId().replace(/:/g, "");
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const items = status.includes(value) ? status : [value, ...status];

  const place = () => {
    const b = button.current.getBoundingClientRect(),
      m = menu.current;
    const height = m.offsetHeight || 300;
    const below = b.bottom + 6 + height < innerHeight;
    m.style.left = Math.min(b.left, innerWidth - m.offsetWidth - 8) + "px";
    m.style.top = (below ? b.bottom + 6 : Math.max(8, b.top - height - 6)) + "px";
  };
  useLayoutEffect(() => {
    const m = menu.current as any;
    const toggle = (e) => {
      if (e.newState !== "open") return;
      place();
      const current = m.querySelector('[aria-checked="true"]') || m.querySelector("button");
      current?.focus();
    };
    m.addEventListener("toggle", toggle);
    return () => m.removeEventListener("toggle", toggle);
  });
  const choose = (s) => {
    (menu.current as any).hidePopover?.();
    button.current.focus();
    if (s !== value) onChange(s);
  };
  const keys = (e: React.KeyboardEvent) => {
    const list = [...menu.current.querySelectorAll("button")] as HTMLElement[];
    const i = list.indexOf(document.activeElement as HTMLElement);
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (move) {
      e.preventDefault();
      list[(i + move + list.length) % list.length].focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      list[e.key === "Home" ? 0 : list.length - 1].focus();
    } else if (e.key === "Tab") (menu.current as any).hidePopover?.();
  };
  return (
    <>
      <button
        ref={button}
        type="button"
        className={"chip st-" + statusKey(value) + (compact ? " compact" : "")}
        aria-label={label + ": " + tr(value)}
        aria-haspopup="menu"
        disabled={disabled}
        {...({ popovertarget: "status-" + id } as any)}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <StatusDot value={value} />
        <span>{tr(value)}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      <div
        ref={menu}
        id={"status-" + id}
        role="menu"
        aria-label={label}
        className="menu"
        {...({ popover: "auto" } as any)}
        onKeyDown={keys}
      >
        {items.map((s) => (
          <button
            key={s}
            type="button"
            role="menuitemradio"
            aria-checked={s === value}
            disabled={!status.includes(s)}
            onClick={() => choose(s)}
          >
            <StatusDot value={s} />
            {tr(s)}
            {s === value && <Check className="tick" aria-hidden="true" />}
          </button>
        ))}
      </div>
    </>
  );
}
