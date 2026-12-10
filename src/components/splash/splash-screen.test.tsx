import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SplashScreen } from "./splash-screen";
import { SPLASH_SKIP_SCRIPT } from "./splash-skip";

const lewati = () => screen.queryByRole("button", { name: "Lewati layar pembuka" });

function motion(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduce }) as unknown as typeof window.matchMedia;
}

describe("SplashScreen (PRD Revisi 1 §2)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    delete document.documentElement.dataset.splash;
    motion(false);
  });
  afterEach(() => vi.useRealTimers());

  it("plays once per session and is gone after 2.2 s", () => {
    render(<SplashScreen />);
    const splash = lewati()!;
    expect(splash).toHaveClass("splash");
    expect(sessionStorage.getItem("pelita:splash")).toBe("1");
    expect(splash.querySelectorAll("image")).toHaveLength(4);
    expect(splash.querySelector("mask path")).toHaveClass("splash-gores");
    act(() => vi.advanceTimersByTime(2199));
    expect(lewati()).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(lewati()).not.toBeInTheDocument();
  });

  it("a tap skips it", () => {
    render(<SplashScreen />);
    fireEvent.click(lewati()!);
    expect(lewati()).not.toBeInTheDocument();
  });

  it("does not play again in the same session", () => {
    sessionStorage.setItem("pelita:splash", "1");
    document.documentElement.dataset.splash = "skip";
    render(<SplashScreen />);
    expect(lewati()).not.toBeInTheDocument();
  });

  it("with reduce motion shows the still logo for 0.8 s", () => {
    motion(true);
    render(<SplashScreen />);
    expect(lewati()).toHaveAttribute("data-diam");
    act(() => vi.advanceTimersByTime(800));
    expect(lewati()).not.toBeInTheDocument();
  });
});

describe("SPLASH_SKIP_SCRIPT (runs before the first paint)", () => {
  // Our own constant, evaluated the way the browser runs the inline script.
  // eslint-disable-next-line sonarjs/code-eval
  const run = () => new Function(SPLASH_SKIP_SCRIPT)();

  beforeEach(() => {
    sessionStorage.clear();
    delete document.documentElement.dataset.splash;
    document.cookie = "pelita-splash=; max-age=0";
  });

  it("leaves a fresh session alone", () => {
    run();
    expect(document.documentElement.dataset.splash).toBeUndefined();
  });

  it("hides the splash when this session already saw it", () => {
    sessionStorage.setItem("pelita:splash", "1");
    run();
    expect(document.documentElement.dataset.splash).toBe("skip");
  });

  it("hides it when turned off with a cookie (end-to-end tests)", () => {
    document.cookie = "pelita-splash=mati";
    run();
    expect(document.documentElement.dataset.splash).toBe("skip");
  });

  it("never breaks the page when storage is blocked", () => {
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(run).not.toThrow();
    get.mockRestore();
  });
});
