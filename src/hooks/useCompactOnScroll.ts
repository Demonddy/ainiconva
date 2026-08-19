import { useLayoutEffect, useState, type RefObject } from "react";

/** Compact after scrolling down; expand again near the top (hysteresis avoids flicker). */
export function useCompactOnScroll(
  scrollRef: RefObject<HTMLElement | null>,
  enterAt = 40,
  leaveAt = 12,
) {
  const [compact, setCompact] = useState(false);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const onScroll = () => {
      const top = el.scrollTop;
      setCompact((was) => (was ? top > leaveAt : top > enterAt));
    };

    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [scrollRef, enterAt, leaveAt]);

  return compact;
}
