import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchTracker } from "../lib/search-tracking";

describe("SearchTracker", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("debounces search analytics for 5 seconds", () => {
    const onSearch = vi.fn();
    const onNoResults = vi.fn();
    const tracker = new SearchTracker({ onSearch, onNoResults });

    tracker.track("egfr", 3);
    expect(onSearch).not.toHaveBeenCalled();

    vi.advanceTimersByTime(4999);
    expect(onSearch).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith("egfr", 3);
    expect(onNoResults).not.toHaveBeenCalled();
  });

  it("calls onNoResults when resultCount is 0", () => {
    const onSearch = vi.fn();
    const onNoResults = vi.fn();
    const tracker = new SearchTracker({ onSearch, onNoResults });

    tracker.track("nonexistent", 0);
    vi.advanceTimersByTime(5000);

    expect(onSearch).toHaveBeenCalledWith("nonexistent", 0);
    expect(onNoResults).toHaveBeenCalledTimes(1);
    expect(onNoResults).toHaveBeenCalledWith("nonexistent");
  });

  it("does not call onNoResults when resultCount > 0", () => {
    const onSearch = vi.fn();
    const onNoResults = vi.fn();
    const tracker = new SearchTracker({ onSearch, onNoResults });

    tracker.track("egfr", 3);
    vi.advanceTimersByTime(5000);

    expect(onSearch).toHaveBeenCalledWith("egfr", 3);
    expect(onNoResults).not.toHaveBeenCalled();
  });

  it("resets dedupe on empty query", () => {
    const onSearch = vi.fn();
    const onNoResults = vi.fn();
    const tracker = new SearchTracker({ onSearch, onNoResults });

    tracker.track("egfr", 3);
    tracker.track("", 0);
    vi.advanceTimersByTime(5000);

    expect(onSearch).not.toHaveBeenCalled();
    expect(onNoResults).not.toHaveBeenCalled();
  });

  it("cancel() clears the pending timeout", () => {
    const onSearch = vi.fn();
    const onNoResults = vi.fn();
    const tracker = new SearchTracker({ onSearch, onNoResults });

    tracker.track("egfr", 3);
    tracker.cancel();
    vi.advanceTimersByTime(5000);

    expect(onSearch).not.toHaveBeenCalled();
    expect(onNoResults).not.toHaveBeenCalled();
  });

  it("a new track() call cancels the previous pending timeout", () => {
    const onSearch = vi.fn();
    const onNoResults = vi.fn();
    const tracker = new SearchTracker({ onSearch, onNoResults });

    tracker.track("egfr", 3);
    tracker.track("creatinine", 5);
    vi.advanceTimersByTime(5000);

    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith("creatinine", 5);
  });

  it("uses a default debounce of 5000ms", () => {
    const onSearch = vi.fn();
    const onNoResults = vi.fn();
    const tracker = new SearchTracker({ onSearch, onNoResults });

    tracker.track("egfr", 3);
    vi.advanceTimersByTime(4999);
    expect(onSearch).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
});
