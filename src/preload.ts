const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  sendToAI: (payload) => ipcRenderer.invoke('ai-request', payload),
  resizeWindow: (width, height) => ipcRenderer.send('resize-window', { width, height }),
  moveWindow: (x, y) => ipcRenderer.send('move-window', { x, y }),
  startDrag: (offset) => ipcRenderer.send('start-drag', offset),
  stopDrag: () => ipcRenderer.send('stop-drag'),
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
});
