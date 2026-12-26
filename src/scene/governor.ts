const WINDOW = 120;

/**
 * Lowers the resolution when a third of the last two seconds ran long, and climbs back
 * when a whole window is smooth. A lone hitch says nothing about the GPU, so it is ignored.
 */
export class Governor {
  private scale = 1;
  private frames = 0;
  private slow = 0;
  private calm = 0;
  /** The canvas goes back to full resolution on a resize, so the count starts over with it. */
  reset() {
    this.scale = 1;
    this.frames = this.slow = this.calm = 0;
  }
  push(dt: number): number | null {
    if (dt > 0.021) this.slow++;
    if (++this.frames < WINDOW) return null;
    const { slow } = this;
    this.frames = this.slow = 0;
    this.calm = slow <= 2 ? this.calm + 1 : 0;
    if (slow > WINDOW / 3 && this.scale > 0.55) return (this.scale = Math.max(this.scale * 0.85, 0.55));
    if (this.calm >= 6 && this.scale < 1) {
      this.calm = 0;
      return (this.scale = Math.min(this.scale * 1.08, 1));
    }
    return null;
  }
}
