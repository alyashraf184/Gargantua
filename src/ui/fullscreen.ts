import { desktopApp } from '../desktopApp';

/**
 * Fullscreen in a web browser. The Windows program does not need this, because it
 * starts in fullscreen and has its own key for it (F11).
 */

/** A newer part of some browsers that TypeScript does not know yet. */
interface KeyboardLock {
  lock?(keys: readonly string[]): Promise<void>;
}

/** Phones and pages inside of other pages often do not allow fullscreen. */
export function canGoFullscreen(): boolean {
  return !desktopApp() && document.fullscreenEnabled === true;
}

export function isFullscreen(): boolean {
  return Boolean(document.fullscreenElement);
}

/** Browsers only allow this right after a key press or a click. */
export async function toggleFullscreen(): Promise<void> {
  if (!canGoFullscreen()) return;
  try {
    if (isFullscreen()) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await keepEscape();
  } catch {
    // The browser said no. The game simply stays in its window.
  }
}

/** Tells the listener about every change, whoever made it. Returns a way to stop. */
export function watchFullscreen(listener: (isOn: boolean) => void): () => void {
  const tell = (): void => listener(isFullscreen());
  document.addEventListener('fullscreenchange', tell);
  return () => document.removeEventListener('fullscreenchange', tell);
}

/**
 * Normally the browser takes the Esc key to leave fullscreen, and the game never hears
 * about it. Chrome and Edge can hand it to us, so that Esc still pauses the game (holding
 * it down leaves fullscreen). In other browsers, one press of Esc leaves fullscreen
 * and a second one pauses.
 */
async function keepEscape(): Promise<void> {
  const { keyboard } = navigator as Navigator & { keyboard?: KeyboardLock };
  try {
    await keyboard?.lock?.(['Escape']);
  } catch {
    // Not allowed here. Esc then works like on every other website.
  }
}
