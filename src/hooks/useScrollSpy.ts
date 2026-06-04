import { useEffect, useState } from "react";

/**
 * Returns the id of the section currently nearest the top of the viewport.
 * Handles short pages and scrolling near/at the bottom of the page.
 */
export function useScrollSpy(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? "");

  useEffect(() => {
    const updateActive = () => {
      if (ids.length === 0) return;

      // 1. Check if we are at the absolute bottom of the page
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const isAtBottom = window.scrollY >= maxScroll - 30;

      if (isAtBottom) {
        setActive(ids[ids.length - 1]);
        return;
      }

      // 2. Otherwise, find the last section that has scrolled past the threshold
      const threshold = 250; // pixels from the top of the viewport
      let currentActive = ids[0];

      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= threshold) {
            currentActive = id;
          } else {
            // Since sections are in document order, we can stop once we find one below threshold
            break;
          }
        }
      }

      setActive(currentActive);
    };

    // Run initially
    updateActive();

    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);

    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, [ids.join("|")]);

  return active;
}
