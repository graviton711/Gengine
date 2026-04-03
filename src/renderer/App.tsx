import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { JarvisBall } from './components/JarvisBall';
import { ChatInterface } from './components/ChatInterface';
import { QuickLookSurface } from './components/QuickLookSurface';
import './index.css';

declare global {
  interface Window {
    electronAPI: {
      sendToAI: (payload: any) => Promise<any>;
      resizeWindow: (width: number, height: number) => void;
      moveWindow: (x: number, y: number) => void;
      startDrag: (offset: { x: number; y: number }) => void;
      stopDrag: () => void;
    };
  }
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Good morning. I am Jarvis. How can I assist your workflow today?',
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isQuickLookOpen, setIsQuickLookOpen] = useState(false);
  const [quickLookContent, setQuickLookContent] = useState('');

  const toggleChat = (state: boolean) => {
    if (state) {
      // MỞ CHAT: Resize window trước để có khung hình mới
      window.electronAPI.resizeWindow(340, 500);
      setIsOpen(true);
    } else {
      // TẮT CHAT: Đóng UI trước để chạy hiệu ứng biến mất (Exit Animation)
      setIsOpen(false);
      setIsQuickLookOpen(false);
      // Đợi hiệu ứng kết thúc (~200ms) rồi mới thu nhỏ cửa sổ
      setTimeout(() => {
        window.electronAPI.resizeWindow(120, 120);
      }, 250);
    }
  };

  const handleSend = async (content: string) => {
    if (!content.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    try {
      const response = await window.electronAPI.sendToAI({
        messages: [
          { role: 'system', content: 'You are JARVIS, a professional AI assistant with a minimalist aesthetic.' },
          ...messages.map(m => ({ role: m.role, content: m.content })),
          { role: 'user', content: userMessage.content }
        ]
      });

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.error ? `ERR_CORE_DISCONNECT: ${response.error}` : response.choices[0].message.content,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      setMessages(prev => [...prev, { id: 'err', role: 'assistant', content: 'CORE_TIMEOUT: System unavailable.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleQuickLook = (content: string) => {
    if (isQuickLookOpen && quickLookContent === content) {
      setIsQuickLookOpen(false);
      window.electronAPI.resizeWindow(340, 500);
    } else {
      setQuickLookContent(content);
      setIsQuickLookOpen(true);
      window.electronAPI.resizeWindow(900, 500);
    }
  };

  const clearChat = () => {
    setMessages([{
      id: Date.now().toString(),
      role: 'assistant',
      content: 'System memory cleared. Ready for new input.',
    }]);
  };

  return (
    <div className="w-screen h-screen relative overflow-hidden bg-transparent">
      <QuickLookSurface 
        isOpen={isQuickLookOpen} 
        content={quickLookContent} 
        onClose={() => {
          setIsQuickLookOpen(false);
          window.electronAPI.resizeWindow(340, 500);
        }} 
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
            <JarvisBall
              onClick={() => toggleChat(true)}
              isExpanded={false}
              isTyping={isTyping}
            />
          </motion.div>
        ) : (
          <motion.div
            layout
            key="chat-container"
            className={`fixed h-[500px] flex items-center justify-center p-4 z-50 ${isQuickLookOpen ? 'right-4 w-[340px]' : 'inset-0 w-[340px]'}`}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.2 } }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 120,
              mass: 1
            }}
          >
            <ChatInterface 
              messages={messages}
              isTyping={isTyping}
              onSend={handleSend}
              onClear={clearChat}
              onCollapse={() => toggleChat(false)}
              onQuickLook={handleQuickLook}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
