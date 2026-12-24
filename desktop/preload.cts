import { contextBridge, ipcRenderer } from 'electron';

/**
 * The only door between the game and the program around it. The game cannot reach
 * your files or Windows. All it can do is ask to be closed.
 */
contextBridge.exposeInMainWorld('desktopApp', {
  quit: (): void => ipcRenderer.send('quit'),
});
