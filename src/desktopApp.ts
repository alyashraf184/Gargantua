/** What the program found on GitHub. */
export type UpdateNews =
  | { is: 'newest' }
  /** `canInstall` is false if the program cannot replace its own file. Then it only opens the download page. */
  | { is: 'newer'; version: string; canInstall: boolean };

/** What the Windows program offers to the game. See the "desktop" folder. */
export interface DesktopApp {
  quit(): void;
  /** Asks GitHub for the newest version. Fails without internet. */
  lookForUpdate(): Promise<UpdateNews>;
  /**
   * Gets it, and starts the game again with it.
   *
   * @param onProgress how much of it is there, from 0 to 1
   */
  getUpdate(onProgress: (share: number) => void): Promise<void>;
}

declare global {
  /** Missing in a normal browser, because a web page cannot close itself, and is always the newest version. */
  var desktopApp: DesktopApp | undefined;
}

export const desktopApp = (): DesktopApp | undefined => globalThis.desktopApp;
