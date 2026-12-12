import type { ReactElement } from "react";
import { render, type RenderOptions } from "@testing-library/react";

import { AppProviders } from "../../src/app/AppProviders";

export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">,
) {
  return render(ui, {
    wrapper: ({ children }) => <AppProviders>{children}</AppProviders>,
    ...options,
  });
}
