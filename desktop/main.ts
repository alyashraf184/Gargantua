import { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session, shell } from 'electron';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { gameFile, HOME, SCHEME } from './gameFiles.js';
import { photoPath } from './photos.js';
import { offerUpdates } from './updater.js';

/** The program around the game: one fullscreen window that shows nothing else. */

const NIGHT = '#07060d';
/** Where pictures and sounds that the game makes itself come from. */
const OWN_ADDRESSES = [`${SCHEME}:`, 'data:', 'blob:'];

// Has to happen before the program is ready. "standard" and "secure" make the
// browser inside treat our address like a normal website, with a saved game.
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true } },
]);

let window: BrowserWindow | undefined;

// Starting the program twice brings the first one back to the front.
if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });
  app.on('window-all-closed', () => app.quit());
  void app.whenReady().then(start);
} else {
  app.quit();
}

function start(): void {
  // The usual menu has entries like "Reload" and "Zoom" that only disturb a game.
  Menu.setApplicationMenu(null);
  const folder = path.join(import.meta.dirname, 'game');
  protocol.handle(SCHEME, (request) => gameFile(request, folder));
  lockDown();
  // Only our own page may close the program.
  ipcMain.on('quit', ({ senderFrame }) => {
    if (senderFrame?.url === HOME) app.quit();
  });
  offerUpdates(() => window);
  window = openWindow();
}

/** The game needs no internet, no camera and no other rights. So it gets none. Updates have their own line, see updater.ts. */
function lockDown(): void {
  const { defaultSession } = session;
  defaultSession.setPermissionRequestHandler((_contents, _permission, answer) => answer(false));
  defaultSession.setPermissionCheckHandler(() => false);
  defaultSession.webRequest.onBeforeRequest(({ url }, answer) => {
    answer({ cancel: !OWN_ADDRESSES.some((address) => url.startsWith(address)) });
  });
  // A photo goes straight into the Pictures folder, without a question in the middle of the game.
  defaultSession.on('will-download', (event, item) => {
    const download = { url: item.getURL(), mime: item.getMimeType(), name: item.getFilename() };
    const place = photoPath(app.getPath('pictures'), download);
    if (!place) return event.preventDefault();
    mkdirSync(path.dirname(place), { recursive: true });
    item.setSavePath(place);
  });
}

function openWindow(): BrowserWindow {
  const game = new BrowserWindow({
    title: 'Gargantua',
    // The size after F11. It starts in fullscreen.
    width: 1280,
    height: 720,
    minWidth: 640,
    minHeight: 360,
    useContentSize: true,
    fullscreen: true,
    // No white flash: the window stays hidden until the first picture is ready.
    show: false,
    backgroundColor: NIGHT,
    webPreferences: {
      preload: path.join(import.meta.dirname, 'preload.cjs'),
      // Keep the page in its cage, even if there were a mistake in the game.
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      devTools: !app.isPackaged,
      spellcheck: false,
      // In a real program the music may begin with the first picture.
      autoplayPolicy: 'no-user-gesture-required',
    },
  });
  const { webContents } = game;

  game.once('ready-to-show', () => game.show());
  webContents.on('before-input-event', (event, { type, key, alt, isAutoRepeat }) => {
    if (type !== 'keyDown' || !(key === 'F11' || (key === 'Enter' && alt))) return;
    event.preventDefault();
    // Holding the key down would switch back and forth all the time.
    if (isAutoRepeat) return;
    game.setFullScreen(!game.isFullScreen());
  });

  // The page never goes anywhere else. Links to sources open in your normal browser.
  webContents.on('will-navigate', (event) => {
    if (event.url !== HOME) event.preventDefault();
  });
  webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  webContents.on('render-process-gone', () => void offerRestart(game));

  void game.loadURL(HOME);
  return game;
}

/** If the game ever crashes, nobody should sit in front of a black screen. */
async function offerRestart(game: BrowserWindow): Promise<void> {
  const { response } = await dialog.showMessageBox(game, {
    type: 'info',
    title: 'Gargantua',
    message: 'The game stopped by accident.',
    detail: 'Your discoveries are saved.',
    buttons: ['Start again', 'Quit'],
  });
  if (response === 0) void game.loadURL(HOME);
  else app.quit();
}
