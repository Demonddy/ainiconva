import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

type Option = { value: string; label: string };

type Props = {
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  compact?: boolean;
};

type MenuPos = { top: number; left: number; width: number; maxHeight: number };

export function DarkSelect({ value, options, onChange, ariaLabel, compact = false }: Props) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuPos | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const current = options.find((option) => option.value === value) ?? options[0];

  function placeMenu() {
    const button = buttonRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const viewportPad = 8;
    const menuWidth = Math.max(rect.width, compact ? 168 : rect.width);
    const spaceBelow = window.innerHeight - rect.bottom - viewportPad;
    const spaceAbove = rect.top - viewportPad;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(256, Math.max(120, openUp ? spaceAbove - 6 : spaceBelow - 6));
    const top = openUp ? rect.top - maxHeight - 6 : rect.bottom + 6;
    const isRtl = document.documentElement.dir === "rtl";
    const left = isRtl
      ? Math.max(viewportPad, Math.min(rect.left, window.innerWidth - menuWidth - viewportPad))
      : Math.min(
          Math.max(viewportPad, rect.right - menuWidth),
          window.innerWidth - menuWidth - viewportPad,
        );
    setPos({ top, left, width: menuWidth, maxHeight });
  }

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    placeMenu();
    function onReposition() {
      placeMenu();
    }
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, compact]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const menu =
    open && pos
      ? createPortal(
          <ul
            ref={menuRef}
            role="listbox"
            style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
            className="fixed z-[80] overflow-y-auto rounded-2xl border border-cyan-300/30 bg-[#071018] p-1 text-white shadow-[0_16px_40px_rgba(0,0,0,0.55),0_0_22px_rgba(34,211,238,0.16)]"
          >
            {options.map((option) => {
              const selected = option.value === value;
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-start text-sm ${
                      selected ? "bg-emerald-400/18 text-white" : "text-white/85 hover:bg-white/10"
                    }`}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <span className="min-w-0 truncate">{option.label}</span>
                    {selected ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-200" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={compact ? "relative" : "relative mt-1"}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={
          compact
            ? "flex max-w-[7.5rem] items-center gap-1 rounded-full border border-cyan-300/35 bg-[#071018] px-2.5 py-1.5 text-xs text-white outline-none"
            : "flex min-h-11 w-full items-center justify-between rounded-2xl border border-cyan-300/30 bg-[#071018] px-3 py-2.5 text-start text-sm text-white outline-none"
        }
        onClick={() => setOpen((v) => !v)}
      >
        <span className="min-w-0 truncate">{current?.label}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-white/55 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {menu}
    </div>
  );
}
