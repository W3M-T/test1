/** Fixed-step simulation with interpolated rendering. The sim never sees wall-clock time. */
export const STEP = 1 / 120;
const MAX_STEPS = 10;

export class FixedLoop {
  private acc = 0;
  time = 0;
  /** Returns alpha for interpolation. */
  advance(dt: number, step: (dt: number) => void): number {
    this.acc += Math.min(dt, STEP * MAX_STEPS);
    while (this.acc >= STEP) {
      step(STEP);
      this.time += STEP;
      this.acc -= STEP;
    }
    return this.acc / STEP;
  }
}
