import { app, ipcMain, session, shell, type BrowserWindow, type IpcMainInvokeEvent } from 'electron';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { HOME } from './gameFiles.js';
import { canReplace, isNewer, LATEST, mayConnect, readRelease, receive, RELEASE_PAGE, replace, type Release } from './updates.js';

/** The one-file program tells the game where it is. See tools/desktop/oneFile.nsi. */
const LAUNCHER = process.env['GARGANTUA_FILE'];
const ANSWER_MS = 15_000;

/** What the button in the menu gets to know. */
type Found = { is: 'newest' } | { is: 'newer'; version: string; canInstall: boolean };

/**
 * Looks for a new version, but only when somebody presses the button. Until then, the program
 * does not use the internet at all.
 */
export function offerUpdates(window: () => BrowserWindow | undefined): void {
  // Its own small browser session, without cookies, that may only talk to GitHub.
  // The session of the game stays offline.
  const line = session.fromPartition('updates');
  line.setPermissionRequestHandler((_contents, _permission, answer) => answer(false));
  line.webRequest.onBeforeRequest(({ url }, answer) => answer({ cancel: !mayConnect(url) }));

  let release: Release | undefined;
  let isBusy = false;

  /** Only our own page may ask, and only for one thing at a time. */
  const handle = <T>(name: string, work: () => Promise<T>): void => {
    ipcMain.handle(name, async ({ senderFrame }: IpcMainInvokeEvent) => {
      if (senderFrame?.url !== HOME || isBusy) throw new Error('Not now.');
      isBusy = true;
      try {
        return await work();
      } finally {
        isBusy = false;
      }
    });
  };

  handle('look-for-update', async (): Promise<Found> => {
    const answer = await line.fetch(LATEST, {
      headers: { accept: 'application/vnd.github+json' },
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(ANSWER_MS),
    });
    if (!answer.ok) throw new Error(`GitHub answered ${answer.status}.`);
    release = readRelease(await answer.json());
    if (!release) throw new Error('This release is not complete.');
    if (!isNewer(release.version, app.getVersion())) return { is: 'newest' };
    return { is: 'newer', version: release.version, canInstall: await canReplace(LAUNCHER) };
  });

  handle('get-update', async () => {
    if (!release || !isNewer(release.version, app.getVersion())) throw new Error('There is nothing new.');
    if (!LAUNCHER || !(await canReplace(LAUNCHER))) {
      await shell.openExternal(RELEASE_PAGE);
      return;
    }
    const answer = await line.fetch(release.url, { credentials: 'omit', cache: 'no-store' });
    if (!answer.ok || !answer.body) throw new Error(`GitHub answered ${answer.status}.`);
    const fresh = path.join(app.getPath('userData'), 'update', 'fresh.exe');
    let shown = -1;
    await receive(answer.body, release, fresh, (share) => {
      const percent = Math.floor(share * 100);
      if (percent === shown) return;
      shown = percent;
      window()?.webContents.send('update-progress', share);
    });
    await replace(LAUNCHER, fresh);
    startAgain(LAUNCHER);
  });
}

/** Closes this version completely, so that everything is saved, and then starts the new one. */
function startAgain(launcher: string): void {
  app.once('quit', () => {
    const { GARGANTUA_FILE: _, ...env } = process.env;
    spawn(launcher, [], { detached: true, stdio: 'ignore', env }).unref();
  });
  app.quit();
}
