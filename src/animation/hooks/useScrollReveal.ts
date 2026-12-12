import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Observes when a DOM section enters the viewport to trigger its reveal timeline once.
 */
export function useScrollReveal<TElement extends HTMLElement = HTMLElement>(
  threshold = 0.22,
): {
  ref: RefObject<TElement | null>;
  isRevealed: boolean;
} {
  const ref = useRef<TElement | null>(null);
  const [isRevealed, setIsRevealed] = useState(
    () => typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const element = ref.current;
    if (!element || isRevealed || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [isRevealed, threshold]);

  return { ref, isRevealed };
}
