type SearchCallbacks = {
  onSearch: (query: string, resultCount: number) => void;
  onNoResults: (query: string) => void;
};

export class SearchTracker {
  private timeoutId: ReturnType<typeof setTimeout> | null = null;
  private lastQuery = "";

  constructor(
    private readonly callbacks: SearchCallbacks,
    private readonly debounceMs: number = 5000,
  ) {}

  track(query: string, resultCount: number): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    if (!query.trim()) {
      this.lastQuery = "";
      return;
    }

    this.lastQuery = query;

    this.timeoutId = setTimeout(() => {
      this.timeoutId = null;
      this.callbacks.onSearch(query, resultCount);
      if (resultCount === 0) this.callbacks.onNoResults(query);
    }, this.debounceMs);
  }

  cancel(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  getLastQuery(): string {
    return this.lastQuery;
  }
}
