// A pending deadline is durable across focus changes and is consumed only by an idle foreground screen.
// A recurring foreground check avoids relying on one timer that Android can suspend or lose.
export class RetrySchedule {
  private deadline: number | null = null;
  private failures = 0;
  private failureStatus: number | null = null;

  failed(status: number, now = Date.now()) {
    const delay = status === 429 ? 60000 : Math.min(30000, 3000 * 2 ** Math.min(this.failures++, 4));
    this.failureStatus = status;
    this.deadline = now + delay;
  }

  get pending() { return this.deadline !== null; }
  get canWakeOnConnection() { return this.failureStatus !== 429 || this.deadline === null; }

  takeDue(enabled: boolean, busy: boolean, now = Date.now()) {
    if (!enabled || busy || this.deadline === null || now < this.deadline) return false;
    this.deadline = null;
    return true;
  }

  cancel() { this.deadline = null; this.failureStatus = null; }
  reset() { this.cancel(); this.failures = 0; }
}
