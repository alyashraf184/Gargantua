/**
 * Tells a hand that moves the mouse from a mouse that only lies there.
 *
 * When a menu opens below a resting mouse, the browser reports "the mouse is here now", as
 * if somebody had moved it. The menu once believed that and chose the button below it. So
 * Enter could press "Quit", although the player had never looked at that button.
 */
export class RealMouse {
  private last: { x: number; y: number } | undefined;

  /**
   * Call this for every movement that the browser reports.
   * @returns true if the mouse is at another place than before
   */
  hasMoved({ screenX: x, screenY: y }: { screenX: number; screenY: number }): boolean {
    // Places on the screen, because a window that becomes fullscreen moves below the mouse.
    const { last } = this;
    this.last = { x, y };
    // The first report only says where the mouse is. It says nothing about a movement.
    return last !== undefined && (last.x !== x || last.y !== y);
  }

  /** While somebody is in another window, we do not see the mouse. So the next report is a first one again. */
  forget(): void {
    this.last = undefined;
  }
}
