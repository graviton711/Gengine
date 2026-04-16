import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
   sendToAI: (payload: { messages: any[] }) => ipcRenderer.invoke('ai-request', payload),
  resizeWindow: (options: { width: number, height: number, center?: boolean }) => ipcRenderer.send('resize-window', options),
  moveWindow: (x: number, y: number) => ipcRenderer.send('move-window', { x, y }),
  startDrag: (offset: { x: number; y: number }) => ipcRenderer.send('start-drag', offset),
  stopDrag: () => ipcRenderer.send('stop-drag'),
  setIgnoreMouse: (ignore: boolean) => ipcRenderer.send('set-ignore-mouse', ignore),
  selectFile: () => ipcRenderer.invoke('select-file'),
  quitApp: () => ipcRenderer.send('quit-app'),
  getAutoStartStatus: () => ipcRenderer.invoke('get-autostart-status'),
  toggleAutoStart: () => ipcRenderer.invoke('toggle-autostart'),
  saveFile: (payload: { content: string, filename: string }) => ipcRenderer.invoke('save-file', payload),
});
