import { contextBridge, ipcRenderer } from 'electron';

/**
 * The only door between the game and the program around it. The game cannot reach
 * your files or Windows. All it can do is ask to be closed, and ask for a new version.
 * It cannot say where that comes from.
 */
contextBridge.exposeInMainWorld('desktopApp', {
  quit: (): void => ipcRenderer.send('quit'),
  lookForUpdate: (): Promise<unknown> => ipcRenderer.invoke('look-for-update'),
  getUpdate: (onProgress: (share: number) => void): Promise<unknown> => {
    const tell = (_event: unknown, share: number): void => onProgress(share);
    ipcRenderer.on('update-progress', tell);
    return ipcRenderer.invoke('get-update').finally(() => ipcRenderer.off('update-progress', tell));
  },
});
