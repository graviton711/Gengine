import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Search, Clock, MessageSquare } from 'lucide-react';

interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: number;
}

interface ConversationSidebarProps {
  isOpen: boolean;
  activeId: string | null;
  history: ConversationSummary[];
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  theme: 'light' | 'dark';
}

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  isOpen,
  activeId,
  history,
  onSelect,
  onNewChat,
  onDelete,
  theme
}) => {
  const [search, setSearch] = React.useState('');

  const filteredHistory = history.filter(item => 
    item.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          layout
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 240, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="h-full premium-glass border-r border-white/10 flex flex-col overflow-hidden rounded-l-[18px] shrink-0"
          style={{ 
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            boxShadow: '20px 0 50px rgba(0,0,0,0.3)'
          }}
        >
          <motion.div 
            layout="position"
            className="flex flex-col h-full w-[240px]"
          >
            {/* Header */}
            <div className="px-4 py-5 flex items-center justify-between">
              <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">Archives</h2>
              <button
                onClick={onNewChat}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-neural-cyan/20 text-white/40 hover:text-neural-cyan transition-all group"
                title="New Session"
              >
                <Plus size={14} strokeWidth={2.5} className="group-hover:rotate-90 transition-transform" />
              </button>
            </div>

            {/* Search */}
            <div className="px-4 pb-4">
              <div className="relative group">
                <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-neural-cyan transition-colors" />
                <input
                  type="text"
                  placeholder="Find session..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-white/[0.03] border border-white/5 focus:border-neural-cyan/20 rounded-lg pl-8 pr-3 py-1.5 text-[9px] outline-none transition-all placeholder:text-white/10"
                />
              </div>
            </div>

            {/* History List */}
            <div className="flex-1 overflow-y-auto px-2 py-2 scroll-smooth scrollbar-hide">
              {filteredHistory.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-20 py-10">
                  <Clock size={24} />
                  <p className="mt-2 text-[8px] font-bold uppercase tracking-widest">No Records</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      className="group relative"
                    >
                      <button
                        onClick={() => onSelect(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-left ${
                          activeId === item.id 
                          ? 'bg-neural-cyan/5 border border-neural-cyan/10 cursor-default shadow-[0_4px_12px_rgba(0,0,0,0.1)]' 
                          : 'hover:bg-white/5 border border-transparent'
                        }`}
                      >
                        <div className={`w-1.5 h-1.5 rounded-full shrink-0 transition-all ${activeId === item.id ? 'bg-neural-cyan ring-4 ring-neural-cyan/20' : 'bg-white/10 group-hover:bg-white/30'}`} />
                        <div className="flex flex-col min-w-0">
                          <span className={`text-[10px] font-bold truncate ${activeId === item.id ? 'text-neural-cyan' : 'text-white/60 group-hover:text-white'}`}>
                            {item.title || 'Unknown Session'}
                          </span>
                          <span className="text-[7.5px] opacity-20 mt-0.5 font-medium tabular-nums">
                            {new Date(item.updatedAt).toLocaleDateString([], { month: '2-digit', day: '2-digit', year: '2-digit' })}
                          </span>
                        </div>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(item.id);
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-red-500/0 hover:bg-red-500/20 text-red-500/0 hover:text-red-400 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Info */}
            <div className="p-4 border-t border-white/5">
              <p className="text-[8px] font-bold text-white/20 uppercase tracking-[0.2em] text-center">Archive Storage v1.0</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
