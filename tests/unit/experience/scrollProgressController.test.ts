import { afterEach, describe, expect, it, vi } from "vitest";

import { ScrollProgressController } from "../../../src/features/experience/controller/ScrollProgressController";

describe("ScrollProgressController", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads normalized scroll progress safely and handles zero scrollable height", () => {
    const controller = new ScrollProgressController();

    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 800,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 800,
    });
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 0,
    });

    expect(controller.readNormalizedProgress()).toBe(0);

    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 2800,
    });
    Object.defineProperty(window, "scrollY", {
      configurable: true,
      value: 1000,
    });

    expect(controller.readNormalizedProgress()).toBeCloseTo(0.5, 5);
  });

  it("emits initial progress on start and scrolls to top with reduced-motion awareness", () => {
    const controller = new ScrollProgressController();
    const scrollSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const onProgress = vi.fn();

    controller.start(onProgress);
    expect(onProgress).toHaveBeenCalledTimes(1);

    controller.scrollToTop(true);
    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, behavior: "auto" });

    controller.scrollToTop(false);
    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

    controller.stop();
  });
});
