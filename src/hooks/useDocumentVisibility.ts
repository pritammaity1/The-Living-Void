import { useSyncExternalStore } from "react";

import {
  isDocumentVisible,
  subscribeToDocumentVisibility,
} from "../utils/browser/documentVisibility";

/**
 * Tracks whether the browser tab/document is currently visible.
 */
export function useDocumentVisibility(): boolean {
  return useSyncExternalStore(
    subscribeToDocumentVisibility,
    isDocumentVisible,
    () => true,
  );
}
