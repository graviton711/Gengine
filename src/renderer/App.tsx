import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GEngineBall } from './components/GEngineBall';
import { ChatInterface } from './components/ChatInterface';
import { QuickLookSurface } from './components/QuickLookSurface';
import { ConfirmationModal } from './components/ConfirmationModal';
import { Toast } from './components/Toast';
import './index.css';

declare global {
  interface Window {
    electronAPI: {
      sendToAI: (payload: any) => Promise<any>;
      resizeWindow: (options: { width: number, height: number, center?: boolean }) => void;
      moveWindow: (x: number, y: number) => void;
      startDrag: (offset: { x: number; y: number }) => void;
      stopDrag: () => void;
      getAutoStartStatus: () => Promise<boolean>;
      toggleAutoStart: () => Promise<boolean>;
      getAPIConfig: () => Promise<{ apiEndpoint: string, apiToken: string, chatModel: string, extractionModel: string, embeddingModel: string }>;
      saveAPIConfig: (config: { apiEndpoint: string, apiToken: string, chatModel: string, extractionModel: string, embeddingModel: string }) => Promise<void>;
      getHistory: () => Promise<any[]>;
      loadChat: (id: string) => Promise<any>;
      saveChat: (conversation: any) => Promise<void>;
      deleteChat: (id: string) => Promise<void>;
      quitApp: () => void;
    };
  }
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isQuickLookOpen, setIsQuickLookOpen] = useState(false);
  const [quickLookContent, setQuickLookContent] = useState('');
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [isAutoStartEnabled, setIsAutoStartEnabled] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [undoBuffer, setUndoBuffer] = useState<{ message: Message; index: number } | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [historySummaries, setHistorySummaries] = useState<any[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [apiConfig, setApiConfig] = useState<{ apiEndpoint: string, apiToken: string, chatModel: string, extractionModel: string, embeddingModel: string }>({
    apiEndpoint: '',
    apiToken: '',
    chatModel: 'gemini-3.8-flash',
    extractionModel: 'gemini-3.5-flash-lite',
    embeddingModel: 'gemini-embedding-2'
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('gengine-theme');
    return (saved as 'light' | 'dark') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('gengine-theme', theme);
  }, [theme]);

  useEffect(() => {
    const fetchConfigs = async () => {
      const autoStart = await window.electronAPI.getAutoStartStatus();
      setIsAutoStartEnabled(autoStart);
      
      const config = await window.electronAPI.getAPIConfig();
      setApiConfig(config);

      const history = await window.electronAPI.getHistory();
      setHistorySummaries(history);
    };
    fetchConfigs();
  }, []);

  // Auto-save logic
  useEffect(() => {
    if (activeConversationId && messages.length > 0) {
      const active = historySummaries.find(h => h.id === activeConversationId);
      const title = active?.title || messages[0].content.slice(0, 30) + '...';
      
      const saveTimeout = setTimeout(() => {
        window.electronAPI.saveChat({
          id: activeConversationId,
          title,
          updatedAt: Date.now(),
          messages
        }).then(() => {
          // Refresh summaries without full fetch to keep UI responsive
          setHistorySummaries(prev => {
             const index = prev.findIndex(h => h.id === activeConversationId);
             if (index === -1) return [{ id: activeConversationId, title, updatedAt: Date.now() }, ...prev];
             const newHist = [...prev];
             newHist[index] = { ...newHist[index], updatedAt: Date.now(), title };
             return newHist.sort((a,b) => b.updatedAt - a.updatedAt);
          });
        });
      }, 1000);
      return () => clearTimeout(saveTimeout);
    }
  }, [messages, activeConversationId]);

  const toggleChat = (state: boolean) => {
    if (state) {
      window.electronAPI.resizeWindow({ width: 600, height: 700 });
      setIsOpen(true);
    } else {
      setIsOpen(false);
      setIsQuickLookOpen(false);
      setTimeout(() => {
        window.electronAPI.resizeWindow({ width: 120, height: 120 });
      }, 250);
    }
  };

  const deleteMessage = React.useCallback((id: string) => {
    setMessages(prev => {
      const index = prev.findIndex(m => m.id === id);
      if (index === -1) return prev;
      
      const deletedMessage = prev[index];
      setUndoBuffer({ message: deletedMessage, index });
      return prev.filter(m => m.id !== id);
    });
    setToastMessage('Message deleted');
  }, []);

  const undoDelete = React.useCallback(() => {
    if (!undoBuffer) return;

    const { message, index } = undoBuffer;
    setMessages(prev => {
      const newMessages = [...prev];
      newMessages.splice(index, 0, message);
      return newMessages;
    });
    setUndoBuffer(null);
    setToastMessage('Message restored');
  }, [undoBuffer]);

  const handleSend = React.useCallback(async (content: string, file?: any) => {
    if ((!content.trim() && !file) || isTyping) return;

    let userContent: any = content;
    let displayContent = content;

    if (file) {
      if (file.type === 'image') {
        userContent = [
          { type: 'text', text: content || 'Analyze this image.' },
          { type: 'image_url', image_url: { url: file.content } }
        ];
        displayContent = content ? `${content}\n\n[Image: ${file.name}]` : `[Image: ${file.name}]`;
      } else {
        userContent = `${content}\n\nFile: ${file.name}\n\`\`\`\n${file.content}\n\`\`\``;
        displayContent = `${content}\n\n📄 **${file.name}**\n\`\`\`\n${file.content.slice(0, 500)}${file.content.length > 500 ? '...' : ''}\n\`\`\``;
      }
    }

    if (!activeConversationId) {
      setActiveConversationId(Date.now().toString());
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: displayContent,
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    let currentConfig = apiConfig;
    if (!currentConfig.apiToken) {
      // Fail-safe: Try fetching one more time in case of startup race condition
      const freshConfig = await window.electronAPI.getAPIConfig();
      if (freshConfig.apiToken) {
        currentConfig = freshConfig;
        setApiConfig(freshConfig);
      }
    }

    if (!currentConfig.apiToken) {
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: "⚠️ **Mất kết nối Brain Link**\n\nVui lòng vào **Menu (Ba chấm) -> Brain Link** để nhập **API Key** và **Endpoint**. GEngine cần bộ não để có thể trò chuyện cùng bạn."
        }]);
        setIsTyping(false);
      }, 500);
      return;
    }

    try {
      const response = await window.electronAPI.sendToAI({
        messages: [
          { role: 'system', content: 'You are GENGINE, a professional AI assistant. ALWAYS respond in Vietnamese.' },
          ...messages.map(m => ({ role: m.role, content: m.content })),
          { role: 'user', content: userContent }
        ]
      });

      if (response.error) throw new Error(response.error);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.choices[0].message.content,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      setMessages(prev => [...prev, { 
        id: 'err', 
        role: 'assistant', 
        content: `ERR_CORE_DISCONNECT: ${err.message || 'System unavailable.'}` 
      }]);
    } finally {
      setIsTyping(false);
    }
  }, [isTyping, messages]);

  const handleQuickLook = React.useCallback((content: string) => {
    setQuickLookContent(content);
    setIsQuickLookOpen(true);
    window.electronAPI.resizeWindow({ width: 900, height: 750, center: true });
  }, []);

  const handleToggleAutoStart = async () => {
    const newStatus = await window.electronAPI.toggleAutoStart();
    setIsAutoStartEnabled(newStatus);
    setToastMessage(newStatus ? 'Auto-start enabled' : 'Auto-start disabled');
  };

  const handleNewChat = () => {
    setMessages([]);
    setActiveConversationId(null);
    setIsHistoryOpen(false);
  };

  const handleSelectConversation = async (id: string) => {
    const chat = await window.electronAPI.loadChat(id);
    if (chat) {
      setMessages(chat.messages);
      setActiveConversationId(id);
      setIsHistoryOpen(false);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    await window.electronAPI.deleteChat(id);
    setHistorySummaries(prev => prev.filter(h => h.id !== id));
    if (activeConversationId === id) {
      handleNewChat();
    }
    setToastMessage('Conversation archived');
  };

  const clearChat = () => {
    setMessages([]);
    setIsConfirmingClear(false);
    setToastMessage('Chat history cleared');
  };

  return (
    <div className={`w-screen h-screen relative overflow-hidden bg-transparent ${theme === 'light' ? 'theme-light' : 'theme-dark'}`}>
      <QuickLookSurface
        isOpen={isQuickLookOpen}
        content={quickLookContent}
        theme={theme}
        onClose={() => {
          setIsQuickLookOpen(false);
          window.electronAPI.resizeWindow({ width: 600, height: 700 });
        }}
      />

      <ConfirmationModal
        isOpen={isConfirmingClear}
        onConfirm={clearChat}
        onCancel={() => setIsConfirmingClear(false)}
        title="Clear Memory?"
        message="This will permanently delete all chat history. This action cannot be undone."
      />

      <Toast
        message={toastMessage}
        onUndo={undoDelete}
        theme={theme}
      />

      <AnimatePresence>
        {!isOpen ? (
          <motion.div
            key="ball-container"
            className="fixed top-0 left-0 w-[120px] h-[120px] flex items-center justify-center pointer-events-auto z-50"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.15 } }}
          >
            <GEngineBall
              onClick={() => toggleChat(true)}
              isExpanded={false}
              isTyping={isTyping}
            />
          </motion.div>
        ) : (
          <motion.div
            key="chat-container"
            layout
            className={`fixed inset-0 w-full h-full flex items-center justify-center p-4 transition-all duration-500`}
            style={{ 
              pointerEvents: isQuickLookOpen ? 'none' : 'auto',
              opacity: isQuickLookOpen ? 0 : 1,
              scale: isQuickLookOpen ? 0.9 : 1,
              filter: isQuickLookOpen ? 'blur(10px)' : 'none'
            }}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ 
              opacity: isQuickLookOpen ? 0 : 1, 
              scale: isQuickLookOpen ? 0.9 : 1,
              y: 0 
            }}
            exit={{ opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.2 } }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 120,
              mass: 1
            }}
          >
            <div className="pointer-events-auto">
              <ChatInterface
                messages={messages}
                isTyping={isTyping}
                theme={theme}
                onSetTheme={setTheme}
                onSend={handleSend}
                onSendWithFile={handleSend}
                onToast={setToastMessage}
                onQuit={() => window.electronAPI.quitApp()}
                autoStart={isAutoStartEnabled}
                onToggleAutoStart={handleToggleAutoStart}
                onClear={() => setIsConfirmingClear(true)}
                onDeleteMessage={deleteMessage}
                onCollapse={() => toggleChat(false)}
                onQuickLook={handleQuickLook}
                apiConfig={apiConfig}
                onSaveAPIConfig={async (config) => {
                  await window.electronAPI.saveAPIConfig(config);
                  setApiConfig(config);
                }}
                isHistoryOpen={isHistoryOpen}
                onToggleHistory={() => setIsHistoryOpen(!isHistoryOpen)}
                historySummaries={historySummaries}
                activeConversationId={activeConversationId}
                onSelectConversation={handleSelectConversation}
                onNewChat={handleNewChat}
                onDeleteConversation={handleDeleteConversation}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
