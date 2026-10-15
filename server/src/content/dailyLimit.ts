/** A simple per-day cap on how many products may be sent to a paid AI provider, to protect against runaway cost. */
export class DailyLimit {
  private day = "";
  private used = 0;

  constructor(
    private readonly limit: number,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Returns false (and uses nothing) if the request would go over today's limit. */
  tryConsume(count: number): boolean {
    const today = this.now().toISOString().slice(0, 10);
    if (today !== this.day) {
      this.day = today;
      this.used = 0;
    }
    if (this.used + count > this.limit) return false;
    this.used += count;
    return true;
  }

  remaining(): number {
    const today = this.now().toISOString().slice(0, 10);
    return today !== this.day ? this.limit : Math.max(0, this.limit - this.used);
  }
}
