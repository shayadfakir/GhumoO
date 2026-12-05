import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { sendChatMessage, getChatHistory, clearChatHistory, type ChatMessageItem } from '@/lib/api';
import { ChatStructuredCard } from './ChatStructuredCard';
import { toast } from '@/components/ui/sonner';

export const AiAssistantWidget: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([
    "Plan a 6-day royal heritage trip to Rajasthan",
    "What's the budget for 7 days in Ladakh for 2 people?",
    "Suggest a 4-day spiritual journey to Varanasi & Ayodhya",
    "Top peaceful hill retreats in Himachal and Kashmir"
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Retrieve or create persistent sessionId
  const getSessionId = () => {
    let sid = localStorage.getItem('ghumoo_chat_session_id');
    if (!sid) {
      sid = 'session_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('ghumoo_chat_session_id', sid);
    }
    return sid;
  };

  const sessionId = getSessionId();

  // Load past messages on open
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      getChatHistory(sessionId)
        .then((data) => {
          if (data.messages && data.messages.length > 0) {
            setMessages(data.messages);
          } else {
            // Initial welcome greeting
            setMessages([
              {
                id: 'welcome',
                role: 'assistant',
                content: "Namaste! 🙏 I am your **GhumoO AI Travel Assistant**. How can I help you plan your ideal Indian trip today?",
                timestamp: new Date().toISOString(),
              },
            ]);
          }
        })
        .catch(() => {});
    }
  }, [isOpen, sessionId, messages.length]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessageItem = {
      id: 'user_' + Date.now(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await sendChatMessage({ message: text, sessionId });
      const assistantMessage: ChatMessageItem = {
        id: 'assistant_' + Date.now(),
        role: 'assistant',
        content: res.reply,
        structuredType: res.structuredType,
        structuredData: res.structuredData,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
      if (res.suggestedQuestions && res.suggestedQuestions.length > 0) {
        setSuggestedQuestions(res.suggestedQuestions);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to get reply');
      setMessages((prev) => [
        ...prev,
        {
          id: 'err_' + Date.now(),
          role: 'assistant',
          content: "I apologize, but I encountered a momentary connection issue. Please check your backend connection and try again.",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      await clearChatHistory(sessionId);
      setMessages([
        {
          id: 'welcome_new',
          role: 'assistant',
          content: "Conversation history cleared! Where would you like to travel next?",
          timestamp: new Date().toISOString(),
        },
      ]);
      toast.info('Chat history cleared');
    } catch {
      toast.error('Could not clear history');
    }
  };

  // Don't render the floating widget if user is already on full-screen assistant page
  if (location.pathname === '/assistant' || location.pathname === '/chat') {
    return null;
  }

  return (
    <>
      {/* Floating Trigger Button */}
      <div className="fixed bottom-6 right-6 z-40 flex items-center gap-2">
        {!isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="hidden sm:flex items-center px-3 py-1.5 rounded-full bg-black/80 border border-white/15 text-[11px] font-semibold text-white/90 shadow-xl backdrop-blur-md pointer-events-none"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-2 animate-ping" />
            <span>Chat with GhumoO AI</span>
          </motion.div>
        )}
        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsOpen(!isOpen)}
          className="relative w-13 h-13 p-3.5 rounded-full bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 text-white shadow-xl shadow-emerald-500/25 flex items-center justify-center border border-emerald-300/30 hover:shadow-emerald-500/40 transition-all cursor-pointer"
          aria-label="Open AI Assistant"
        >
          <i className={`fas ${isOpen ? 'fa-xmark' : 'fa-sparkles'} text-lg relative z-10`} />
        </motion.button>
      </div>

      {/* Floating Chat Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-32px)] sm:w-[420px] h-[580px] max-h-[80vh] glass-card rounded-2xl border border-white/15 shadow-2xl flex flex-col overflow-hidden backdrop-blur-xl bg-black/85"
          >
            {/* Header */}
            <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary text-xs font-bold">
                  <i className="fas fa-wand-magic-sparkles" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground">GhumoO AI Assistant</h4>
                  <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Online • Grounded Intelligence
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {/* Full-screen Expand */}
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/assistant');
                  }}
                  className="w-7 h-7 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground flex items-center justify-center text-xs"
                  title="Expand to Full Page"
                >
                  <i className="fas fa-expand" />
                </button>

                {/* Clear Chat */}
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="w-7 h-7 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-rose-400 flex items-center justify-center text-xs"
                  title="Clear Chat History"
                >
                  <i className="fas fa-trash-can" />
                </button>

                {/* Close */}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-7 h-7 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground flex items-center justify-center text-xs"
                >
                  <i className="fas fa-xmark" />
                </button>
              </div>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 scrollbar-hide text-xs">
              {messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <div
                    key={m.id}
                    className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 border border-primary/30">
                        <i className="fas fa-robot" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] p-3 rounded-2xl ${
                        isUser
                          ? 'bg-primary text-primary-foreground rounded-tr-none'
                          : 'bg-white/5 border border-white/10 text-foreground rounded-tl-none'
                      }`}
                    >
                      <div className="whitespace-pre-line leading-relaxed">{m.content}</div>
                      {m.structuredType && (
                        <ChatStructuredCard
                          type={m.structuredType}
                          data={m.structuredData}
                          onSelectPrompt={(p) => handleSend(p)}
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex gap-2.5 items-center">
                  <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px] shrink-0">
                    <i className="fas fa-robot" />
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-muted-foreground flex items-center gap-1.5 text-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:0.4s]" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Chips */}
            {suggestedQuestions.length > 0 && (
              <div className="px-3 py-1.5 border-t border-white/5 flex gap-1.5 overflow-x-auto scrollbar-hide shrink-0 bg-black/20">
                {suggestedQuestions.slice(0, 3).map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="text-[10px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-muted-foreground hover:text-foreground whitespace-nowrap transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 border-t border-white/10 bg-white/5 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about destinations, budget, or itineraries..."
                className="input-glass flex-1 text-xs py-2 px-3 rounded-xl"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold shadow-md shadow-primary/20 disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-110 shrink-0"
              >
                <i className="fas fa-paper-plane" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AiAssistantWidget;
