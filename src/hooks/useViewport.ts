import { useEffect, useState } from "react";

import type { ViewportDimensions } from "../types/rendering.types";
import {
  readViewportDimensions,
  subscribeToViewport,
} from "../utils/browser/viewport";

/**
 * Returns live viewport dimensions and breakpoint classification.
 */
export function useViewport(): ViewportDimensions {
  const [viewport, setViewport] = useState<ViewportDimensions>(() =>
    readViewportDimensions(),
  );

  useEffect(() => {
    return subscribeToViewport((next) => {
      setViewport((current) => {
        if (
          current.width === next.width &&
          current.height === next.height &&
          current.dpr === next.dpr &&
          current.breakpoint === next.breakpoint
        ) {
          return current;
        }
        return next;
      });
    });
  }, []);

  return viewport;
}
