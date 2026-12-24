import '../styles/shyMouse.css';

/** After this long without a movement, the pointer is only in the way of the view. */
const HIDE_AFTER_MS = 2500;

/** Hides the mouse pointer while nobody uses it. The smallest movement brings it back. */
export function hideIdleMouse(root: HTMLElement): void {
  let timer = 0;
  let last = { x: -1, y: -1 };
  const wake = ({ clientX: x, clientY: y }: PointerEvent): void => {
    // The browser also reports a "movement" when a button appears under a resting mouse.
    if (x === last.x && y === last.y) return;
    last = { x, y };
    root.classList.remove('mouse-hidden');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => root.classList.add('mouse-hidden'), HIDE_AFTER_MS);
  };
  window.addEventListener('pointermove', wake);
  window.addEventListener('pointerdown', wake);
}
