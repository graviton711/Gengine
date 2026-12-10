import { app, BrowserWindow, ipcMain, screen, dialog, Tray, Menu, globalShortcut, nativeImage } from 'electron';
import * as path from 'path';
import * as fs from 'fs/promises';
import { MemoryManager, DEFAULT_CHAT_MODEL, DEFAULT_EXTRACTION_MODEL } from './memoryManager';
import { HistoryManager } from './historyManager';
import 'dotenv/config';

let mainWindow: BrowserWindow | null = null;
let memoryManager: MemoryManager;
let historyManager: HistoryManager;

let lastBallX = 0;
let lastBallY = 0;
let tray: Tray | null = null;

function resetBallPosition() {
  if (mainWindow) {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    const padding = 20;
    
    // Bottom right default
    const targetX = width - 120 - padding;
    const targetY = height - 120 - padding;
    
    lastBallX = targetX;
    lastBallY = targetY;
    
    if (mainWindow.getBounds().width <= 120) {
      glideWindowTo(mainWindow, targetX, targetY);
    } else {
      mainWindow.setPosition(targetX, targetY);
    }
    
    mainWindow.show();
    mainWindow.focus();
  }
}

// Helper function for smooth window gliding
function glideWindowTo(win: BrowserWindow, targetX: number, targetY: number, duration: number = 250) {
  const startBounds = win.getBounds();
  const startX = startBounds.x;
  const startY = startBounds.y;
  const startTime = Date.now();

  if (dragInterval) clearInterval(dragInterval);

  dragInterval = setInterval(() => {
    const now = Date.now();
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Exponential ease-out for a snappier feel
    const easeProgress = 1 - Math.pow(2, -10 * progress);

    const currentX = Math.round(startX + (targetX - startX) * easeProgress);
    const currentY = Math.round(startY + (targetY - startY) * easeProgress);

    if (win.isDestroyed()) {
      clearInterval(dragInterval!);
      return;
    }

    win.setBounds({
      x: currentX,
      y: currentY,
      width: 120,
      height: 120
    }, false);

    if (progress >= 1) {
      clearInterval(dragInterval!);
      dragInterval = null;
    }
  }, 16); // 60 FPS
}

// IPC Handler for smart adaptive window resizing
ipcMain.on('resize-window', (_event: any, { width: newWidth, height: newHeight, center = false }: { width: number; height: number; center?: boolean }) => {
  if (mainWindow) {
    const bounds = mainWindow.getBounds();
    const currentDisplay = screen.getDisplayMatching(bounds);
    const { workArea } = currentDisplay;

    const padding = 16;
    let targetX = bounds.x;
    let targetY = bounds.y;

    const actualWidth = Math.round(newWidth);
    const actualHeight = Math.round(newHeight);

    if (center) {
      // Logic for GEngine Reader (Full Stage)
      targetX = Math.round(workArea.x + (workArea.width - actualWidth) / 2);
      targetY = Math.round(workArea.y + (workArea.height - actualHeight) / 2);
      
      // Store current pos before centering so we can return home
      if (bounds.width <= 340) {
        lastBallX = bounds.x;
        lastBallY = bounds.y;
      }
    } else if (newWidth > 300) {
      // Normal Chat expansion logic
      const currentPos = mainWindow.getPosition();
      
      // Only update home position if we are expanding from Ball, not from Reader back to Chat
      if (bounds.width <= 120) {
        lastBallX = currentPos[0];
        lastBallY = currentPos[1];
      }

      if (lastBallX + actualWidth > workArea.x + workArea.width - padding) {
        targetX = workArea.x + workArea.width - actualWidth - padding;
      } else {
        targetX = lastBallX;
      }

      if (lastBallY + actualHeight > workArea.y + workArea.height - padding) {
        targetY = workArea.y + workArea.height - actualHeight - padding;
      } else {
        targetY = lastBallY;
      }
    } else {
      // Phase 1: Collapse
      targetX = bounds.x;
      targetY = bounds.y;

      mainWindow.setBounds({
        width: actualWidth,
        height: actualHeight,
        x: targetX,
        y: targetY
      }, false);

      // Phase 2: Glide back
      if (targetX !== lastBallX || targetY !== lastBallY) {
        glideWindowTo(mainWindow, lastBallX, lastBallY);
      }
      return;
    }

    mainWindow.setBounds({
      width: actualWidth,
      height: actualHeight,
      x: targetX,
      y: targetY
    }, false);

    // Battery Optimization: Manage Sensor state based on window size
    if (actualWidth <= 120) {
      startSensorMode();
    } else {
      stopSensorMode();
      updateIgnoreState(false); // Force clickable in chat mode
    }
  }
});

// VITAL: Multi-layer Mouse Protection System
// Layer 1: Independent Main Process Tracking (Sensor mode)
// This ensures that even if the renderer is hanging/busy, the ball remains clickable.
let sensorInterval: NodeJS.Timeout | null = null;
let currentIgnoreState = false;

function updateIgnoreState(ignore: boolean) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    const bounds = mainWindow.getBounds();
    
    // VITAL: Ngăn chặn lỗi "Chat không click được".
    // Nếu cửa sổ đang mở rộng (Chat mode), tuyệt đối không được bật ignore mouse.
    if (bounds.width > 150) {
      ignore = false;
    }
    
    if (currentIgnoreState !== ignore) {
      mainWindow.setIgnoreMouseEvents(ignore, { forward: true });
      currentIgnoreState = ignore;
    }
  }
}

function startSensorMode() {
  if (sensorInterval) return;
  
  sensorInterval = setInterval(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    
    const bounds = mainWindow.getBounds();
    
    // Only track if in Ball mode (small window)
    if (bounds.width > 150) {
      // In Chat mode, always stay clickable
      updateIgnoreState(false);
      return;
    }

    const mouse = screen.getCursorScreenPoint();
    
    // Check if mouse is within the interactive "Ball Zone"
    // Ball is 64px in a 120px container, but we allow 80px for a "soft" target
    const ballCenterX = bounds.x + bounds.width / 2;
    const ballCenterY = bounds.y + bounds.height / 2;
    const distance = Math.hypot(mouse.x - ballCenterX, mouse.y - ballCenterY);
    
    const isOverBall = distance < 45; // 45px radius for the 120x120 window
    
    updateIgnoreState(!isOverBall);
  }, 100); // 10Hz is plenty for responsiveness (uses <0.01% CPU)
}

function stopSensorMode() {
  if (sensorInterval) {
    clearInterval(sensorInterval);
    sensorInterval = null;
  }
}

ipcMain.on('set-ignore-mouse', (_event, ignore: boolean) => {
  // Respect renderer signals during normal operation
  updateIgnoreState(ignore);
});

// IPC Handler for moving window
ipcMain.on('move-window', (event, { x, y }: { x: number; y: number }) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) {
    const [width, height] = win.getSize();
    win.setBounds({ x, y, width, height });
  }
});

let dragInterval: NodeJS.Timeout | null = null;

ipcMain.on('start-drag', (event) => {
  if (dragInterval) clearInterval(dragInterval);

  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;

  // Crucial: While dragging, we MUST NOT ignore mouse events
  win.setIgnoreMouseEvents(false);

  const startMouse = screen.getCursorScreenPoint();
  const startWin = win.getPosition();
  const [width, height] = win.getSize();

  // FIX: Chốt workArea của màn hình hiện tại ngay từ lúc bắt đầu kéo
  const display = screen.getDisplayMatching(win.getBounds());
  const { workArea } = display;

  // Calculate the constant offset between mouse and window top-left in logical pixels
  const offsetX = startMouse.x - startWin[0];
  const offsetY = startMouse.y - startWin[1];

  dragInterval = setInterval(() => {
    if (win && !win.isDestroyed()) {
      const currentMouse = screen.getCursorScreenPoint();
      let nextX = Math.round(currentMouse.x - offsetX);
      let nextY = Math.round(currentMouse.y - offsetY);

      // Boundary Enforcement sử dụng workArea đã chốt
      // Clamp X
      if (nextX < workArea.x) nextX = workArea.x;
      if (nextX + width > workArea.x + workArea.width) nextX = workArea.x + workArea.width - width;

      // Clamp Y
      if (nextY < workArea.y) nextY = workArea.y;
      if (nextY + height > workArea.y + workArea.height) nextY = workArea.y + workArea.height - height;

      win.setBounds({
        x: nextX,
        y: nextY,
        width: width,
        height: height
      }, false);

      if (width <= 120) {
        lastBallX = nextX;
        lastBallY = nextY;
      }
    }
  }, 8); // 120 FPS for silky dragging on high-refresh monitors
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
    icon: path.resolve(__dirname, 'icon.png'),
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

app.whenReady().then(async () => {
  memoryManager = new MemoryManager();
  historyManager = new HistoryManager();
  
  await memoryManager.init();
  await historyManager.init();
  createWindow();

  // Setup Safety & Interaction systems
  setupTray();
  setupGlobalShortcuts();

  // Start in Sensor mode by default as we start as a Ball
  startSensorMode();
});

function setupTray() {
  const iconPath = path.resolve(app.getAppPath(), 'dist/icon.png');
  const icon = nativeImage.createFromPath(iconPath);
  const trayIcon = icon.resize({ width: 16, height: 16 });
  
  tray = new Tray(trayIcon);
  const contextMenu = Menu.buildFromTemplate([
    { label: 'GEngine Pro', enabled: false },
    { type: 'separator' },
    { label: 'Lôi Quả Cầu ra (Rescue)', click: resetBallPosition },
    { label: 'Mở Chat', click: () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    }},
    { type: 'separator' },
    { label: 'Thoát GEngine', click: () => app.quit() }
  ]);
  
  tray.setToolTip('GEngine Assistant');
  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => {
    resetBallPosition();
  });
}

function setupGlobalShortcuts() {
  // Alt+Shift+G for instant rescue
  globalShortcut.register('Alt+Shift+G', () => {
    resetBallPosition();
  });
}

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      { name: 'Supported files', extensions: ['jpg', 'png', 'gif', 'webp', 'txt', 'md', 'js', 'ts', 'tsx', 'py', 'json', 'pdf'] }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) return null;

  const filePath = result.filePaths[0];
  const fileName = path.basename(filePath);
  const extension = path.extname(filePath).toLowerCase();
  
  try {
    const stats = await fs.stat(filePath);
    if (stats.size > 10 * 1024 * 1024) { // 10MB limit for server stability
      return { error: 'Tập tin quá lớn (Giới hạn 10MB). Hãy chia nhỏ tập tin.' };
    }

    const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(extension);
    
    if (isImage) {
      const buffer = await fs.readFile(filePath);
      const base64 = buffer.toString('base64');
      const mimeType = `image/${extension.replace('.', '')}`;
      return {
        name: fileName,
        path: filePath,
        type: 'image',
        content: `data:${mimeType};base64,${base64}`
      };
    } else {
      const content = await fs.readFile(filePath, 'utf-8');
      return {
        name: fileName,
        path: filePath,
        type: 'text',
        content: content
      };
    }
  } catch (error) {
    return { error: 'READ_ERROR' };
  }
});

ipcMain.handle('ai-request', async (_event: any, payload: { messages: any[] }) => {
  if (!payload || !Array.isArray(payload.messages) || payload.messages.length === 0) {
    return { error: 'INVALID_PAYLOAD: Messages array is required' };
  }
  const { messages } = payload;
  const config = memoryManager.getConfig();
  const apiToken = config.apiToken;
  const apiEndpoint = config.apiEndpoint;
  
  if (!apiToken) {
    return { error: 'CONFIG_MISSING' };
  }
  
  // Step 1: Memory Retrieval
  const userMessage = messages[messages.length - 1].content;
  let relevantMemories: any[] = [];
  try {
    relevantMemories = await memoryManager.search(typeof userMessage === 'string' ? userMessage : JSON.stringify(userMessage));
  } catch (e) {
    console.error('Memory retrieval failed:', e);
  }

  const memoryContext = relevantMemories.length > 0
    ? `\n\n[LONG_TERM_MEMORY]:\n${relevantMemories.map(m => `- ${m.content}`).join('\n')}`
    : '';

  // Inject memory into the system prompt (first message)
  if (messages.length > 0 && messages[0].role === 'system') {
    messages[0].content += memoryContext;
  }

  try {
    const response = await fetch(`${apiEndpoint}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiToken}`
      },
      body: JSON.stringify({
        model: config.chatModel || DEFAULT_CHAT_MODEL,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`AI_SERVER_ERROR (${response.status}):`, errorText);
      return { error: `SERVER_ERROR_${response.status}: ${errorText.slice(0, 100)}` };
    }

    const data = await response.json();
    
    // Step 2: Background Fact Extraction (Asynchronous)
    if (data.choices && data.choices[0].message) {
      const assistantResponse = data.choices[0].message.content;
      extractAndPersist(userMessage, assistantResponse);
    }

    return data;
  } catch (error: any) {
    console.error('AI_REQUEST_FAILED:', error.message);
    return { error: `BRAIN_DISCONNECTED: ${error.message}` };
  }
});

// Helper: Fact Extraction Logic with Retry (Hardened)
async function extractAndPersist(userMsg: any, assistantMsg: string, retries = 2) {
  const config = memoryManager.getConfig();
  const apiToken = config.apiToken;
  const apiEndpoint = config.apiEndpoint;
  if (!apiToken) return;

  try {
    const prompt = `Bạn là hệ thống chiết xuất bộ nhớ của GENGINE. 
Hãy đọc hội thoại dưới đây và trích xuất các SỰ THẬT (Facts) mới, SỞ THÍCH (Preferences), hoặc SỰ KIỆN (Events) quan trọng về người dùng.
Quy tắc:
1. Mỗi sự thật phải ngắn gọn, độc lập.
2. Không trích xuất thông tin tạm thời hoặc không quan trọng.
3. Trả về kết quả dưới dạng danh sách gạch đầu dòng trung lập.
4. Nếu không có gì mới, trả về "NONE".

Hội thoại:
User: ${typeof userMsg === 'string' ? userMsg : '[Attached Content]'}
GEngine: ${assistantMsg}

Trích xuất facts (tiếng Việt):`;

    const response = await fetch(`${apiEndpoint}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiToken}`
      },
      body: JSON.stringify({
        model: config.extractionModel || DEFAULT_EXTRACTION_MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1
      })
    });

    if (response.ok) {
      const data = await response.json();
      const content = data.choices[0].message.content;
      if (content && content.trim() !== 'NONE') {
        const lines = content.split('\n').filter((l: string) => l.trim().startsWith('-'));
        for (const line of lines) {
          const fact = line.replace(/^-/, '').trim();
          if (fact) await memoryManager.addMemory(fact);
        }
      }
    } else if (retries > 0) {
      console.warn(`Fact extraction fallback. Retrying... (${retries} left)`);
      setTimeout(() => extractAndPersist(userMsg, assistantMsg, retries - 1), 2000);
    }
  } catch (e) {
    if (retries > 0) {
       setTimeout(() => extractAndPersist(userMsg, assistantMsg, retries - 1), 2000);
    } else {
       console.error('Fact extraction failed after retries:', e);
    }
  }
}

ipcMain.on('clear-memory', () => {
    memoryManager.clear();
});

ipcMain.handle('get-api-config', async () => {
  return await memoryManager.loadConfig();
});

ipcMain.handle('set-api-config', async (_event, config: any) => {
  await memoryManager.saveConfig(config);
  return { success: true };
});

ipcMain.handle('get-history', () => {
  return historyManager.getHistorySummaries();
});

ipcMain.handle('load-chat', (_event, id: string) => {
  return historyManager.getConversationById(id);
});

ipcMain.handle('save-chat', async (_event, conversation: any) => {
  await historyManager.saveConversation(conversation);
  return { success: true };
});

ipcMain.handle('delete-chat', async (_event, id: string) => {
  await historyManager.deleteConversation(id);
  return { success: true };
});

ipcMain.on('quit-app', () => {
    app.quit();
});

ipcMain.handle('get-autostart-status', () => {
  return app.getLoginItemSettings().openAtLogin;
});

ipcMain.handle('toggle-autostart', () => {
  const current = app.getLoginItemSettings().openAtLogin;
  app.setLoginItemSettings({ openAtLogin: !current });
  return !current;
});

ipcMain.handle('save-file', async (_event, { content, filename }: { content: string; filename: string }) => {
  if (!mainWindow) return { canceled: true };

  const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
    defaultPath: filename,
    filters: [
      { name: 'Markdown', extensions: ['md'] },
      { name: 'Text File', extensions: ['txt'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (canceled || !filePath) return { canceled: true };

  try {
    await fs.writeFile(filePath, content, 'utf-8');
    return { success: true, filePath };
  } catch (err: any) {
    console.error('Failed to save file:', err);
    return { error: err.message };
  }
});
