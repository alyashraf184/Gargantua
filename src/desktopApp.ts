/** What the Windows program offers to the game. See the "desktop" folder. */
export interface DesktopApp {
  quit(): void;
}

declare global {
  /** Missing in a normal browser, because a web page cannot close itself. */
  var desktopApp: DesktopApp | undefined;
}

export const desktopApp = (): DesktopApp | undefined => globalThis.desktopApp;
