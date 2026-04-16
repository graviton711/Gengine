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
  saveFile: (content: string, filename: string) => ipcRenderer.invoke('save-file', { content, filename }),
  getAPIConfig: () => ipcRenderer.invoke('get-api-config'),
  saveAPIConfig: (config: any) => ipcRenderer.invoke('set-api-config', config),
  getHistory: () => ipcRenderer.invoke('get-history'),
  loadChat: (id: string) => ipcRenderer.invoke('load-chat', id),
  saveChat: (conversation: any) => ipcRenderer.invoke('save-chat', conversation),
  deleteChat: (id: string) => ipcRenderer.invoke('delete-chat', id),
});
