import { app, BrowserWindow, ipcMain, screen } from 'electron';
import * as path from 'path';
import 'dotenv/config';

let mainWindow: BrowserWindow | null = null;

let lastBallX = 0;
let lastBallY = 0;

// Helper function for smooth window gliding
function glideWindowTo(win: BrowserWindow, targetX: number, targetY: number, duration: number = 200) {
  const startBounds = win.getBounds();
  const startX = startBounds.x;
  const startY = startBounds.y;
  const startTime = Date.now();

  const interval = setInterval(() => {
    const now = Date.now();
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Cubic ease-out for professional feel: 1 - (1 - x)^3
    const easeProgress = 1 - Math.pow(1 - progress, 3);

    const currentX = Math.round(startX + (targetX - startX) * easeProgress);
    const currentY = Math.round(startY + (targetY - startY) * easeProgress);

    if (win.isDestroyed()) {
      clearInterval(interval);
      return;
    }

    win.setBounds({
      x: currentX,
      y: currentY,
      width: 120,
      height: 120
    }, false);

    if (progress === 1) {
      clearInterval(interval);
    }
  }, 10);
}

// IPC Handler for smart adaptive window resizing
ipcMain.on('resize-window', (_event: any, { width: newWidth, height: newHeight }: { width: number; height: number }) => {
  if (mainWindow) {
    const bounds = mainWindow.getBounds();
    const { workArea } = screen.getDisplayMatching(bounds);

    const padding = 16;
    let targetX = bounds.x;
    let targetY = bounds.y;

    const actualWidth = newWidth > 300 ? newWidth : 120;
    const actualHeight = newHeight > 300 ? newHeight : 120;

    if (newWidth > 300) {
      const currentPos = mainWindow.getPosition();
      lastBallX = currentPos[0];
      lastBallY = currentPos[1];

      if (lastBallX + actualWidth > workArea.x + workArea.width - padding) {
        targetX = workArea.x + workArea.width - actualWidth - padding;
      }
      if (lastBallY + actualHeight > workArea.y + workArea.height - padding) {
        targetY = workArea.y + workArea.height - actualHeight - padding;
      }
    } else {
      // Phase 1: Immediate collapse at current position for zero-jerk feel
      targetX = bounds.x;
      targetY = bounds.y;

      mainWindow.setBounds({
        width: actualWidth,
        height: actualHeight,
        x: targetX,
        y: targetY
      }, false);

      // Phase 2: Smoothly glide back to original home position
      if (targetX !== lastBallX || targetY !== lastBallY) {
        glideWindowTo(mainWindow, lastBallX, lastBallY);
      }
      return;
    }

    mainWindow.setBounds({
      width: Math.round(actualWidth),
      height: Math.round(actualHeight),
      x: Math.round(targetX),
      y: Math.round(targetY)
    }, false);
  }
});

ipcMain.on('set-ignore-mouse', (_event, ignore: boolean) => {
  if (mainWindow) {
    const bounds = mainWindow.getBounds();
    // Senior Logic: If we are in Chat mode (width > 120), NEVER ignore mouse events
    // This prevents the "click-through" bug when transitioning from Ball to Chat
    if (ignore && bounds.width > 120) {
      return;
    }
    mainWindow.setIgnoreMouseEvents(ignore, { forward: true });
  }
});

// IPC Handler for moving window
let dragInterval: NodeJS.Timeout | null = null;

ipcMain.on('start-drag', (event) => {
  if (dragInterval) clearInterval(dragInterval);

  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;

  // Crucial: While dragging, we MUST NOT ignore mouse events
  win.setIgnoreMouseEvents(false);

  const startMouse = screen.getCursorScreenPoint();
  const startWin = win.getPosition();
  const currentBounds = win.getBounds();

  // Calculate the constant offset between mouse and window top-left in logical pixels
  const offsetX = startMouse.x - startWin[0];
  const offsetY = startMouse.y - startWin[1];

  dragInterval = setInterval(() => {
    if (win && !win.isDestroyed()) {
      const currentMouse = screen.getCursorScreenPoint();

      const nextX = Math.round(currentMouse.x - offsetX);
      const nextY = Math.round(currentMouse.y - offsetY);

      // Use setBounds with animation: false for the most stable movement on Windows 11
      win.setBounds({
        x: nextX,
        y: nextY,
        width: currentBounds.width,
        height: currentBounds.height
      }, false);

      // Real-time Home Tracking: Nếu đang ở chế độ Quả cầu, cập nhật "nhà" ngay trong lúc kéo
      if (currentBounds.width <= 120) {
        lastBallX = nextX;
        lastBallY = nextY;
      }
    }
  }, 5); // 200 FPS for extreme smoothness
});

ipcMain.on('stop-drag', () => {
  if (dragInterval) {
    clearInterval(dragInterval);
    dragInterval = null;
  }

  if (mainWindow) {
    const bounds = mainWindow.getBounds();
    // VITAL: Cập nhật Home Position bất kể đang ở chế độ Ball hay Chat
    // Điều này đảm bảo khi đóng chat, Quả cầu không bị teleport về vị trí từ lâu
    lastBallX = bounds.x;
    lastBallY = bounds.y;
  }
});

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  const windowWidth = 120;
  const windowHeight = 120;

  const initialX = screenWidth - windowWidth - 20;
  const initialY = screenHeight - windowHeight - 20;

  lastBallX = initialX;
  lastBallY = initialY;

  mainWindow = new BrowserWindow({
    width: windowWidth,
    height: windowHeight,
    x: initialX,
    y: initialY,
    show: false,
    frame: false,
    resizable: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false, // Avoid window shadow for transparent sphere
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.resolve(app.getAppPath(), 'dist/preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.resolve(app.getAppPath(), 'dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('ai-request', async (_event: any, payload: { messages: any[] }) => {
  const { messages } = payload;
  try {
    const response = await fetch(process.env.AI_API_ENDPOINT || 'https://gemini-multiple-key.vercel.app/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.AI_API_TOKEN || 'graviton711'}`
      },
      body: JSON.stringify({
        model: 'gemini-3.1-flash-lite-preview',
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        temperature: 0.7
      })
    });
    const data = await response.json();
    return data;
  } catch (error: any) {
    return { error: 'BRAIN_DISCONNECTED' };
  }
});
