import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { sendChatMessage, getChatHistory, clearChatHistory, type ChatMessageItem } from '@/lib/api';
import { ChatStructuredCard } from '@/components/ChatStructuredCard';
import { toast } from '@/components/ui/sonner';

const QUICK_PROMPTS = [
  { icon: 'fas fa-crown', label: 'Rajasthan Royal Forts', prompt: 'Plan a 6-day royal heritage trip to Jaipur and Udaipur under ₹30,000' },
  { icon: 'fas fa-mountain', label: 'Himalayan Ladakh Odyssey', prompt: 'Plan a 7-day trip to Leh Ladakh and Pangong Lake' },
  { icon: 'fas fa-om', label: 'Sacred Varanasi & Ayodhya', prompt: "What's the budget for a 4-day spiritual trip to Varanasi and Ayodhya?" },
  { icon: 'fas fa-snowflake', label: 'Kashmir & Gulmarg Snow', prompt: 'Suggest a 5-day winter itinerary for Srinagar and Gulmarg' },
  { icon: 'fas fa-leaf', label: 'Munnar Tea Hills', prompt: 'Plan a peaceful 5-day nature trip to Munnar and Alleppey' },
  { icon: 'fas fa-umbrella-beach', label: 'Tropical Andaman Isles', prompt: 'Create a 5-day island itinerary for Andaman under ₹35,000' },
];

const AiAssistantPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [slots, setSlots] = useState<Record<string, any>>({});
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([
    "Plan a 6-day royal heritage trip to Jaipur & Udaipur",
    "What's the budget for 7 days in Ladakh for 2 people?",
    "Suggest a 4-day spiritual journey to Varanasi & Ayodhya",
    "Create a 5-day itinerary for Srinagar and Gulmarg"
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getSessionId = () => {
    let sid = localStorage.getItem('ghumoo_chat_session_id');
    if (!sid) {
      sid = 'session_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('ghumoo_chat_session_id', sid);
    }
    return sid;
  };

  const sessionId = getSessionId();

  // Load history on mount
  useEffect(() => {
    getChatHistory(sessionId)
      .then((data) => {
        if (data.messages && data.messages.length > 0) {
          setMessages(data.messages);
          setSlots(data.slots || {});
        } else {
          setMessages([
            {
              id: 'welcome',
              role: 'assistant',
              content: "Namaste! 🙏 Welcome to the **GhumoO AI Travel Assistant**.\n\nI can plan route-optimized itineraries, forecast realistic travel expenses with Machine Learning, and recommend incredible places across India.\n\nTell me where you want to go or choose one of the quick suggestions on the left to start!",
              timestamp: new Date().toISOString(),
            },
          ]);
        }
      })
      .catch(() => {});
  }, [sessionId]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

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
      setSlots(res.slots || {});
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
          content: "I'm having trouble connecting to the travel intelligence service. Please check that the server is running and try again.",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = async () => {
    try {
      await clearChatHistory(sessionId);
      setMessages([
        {
          id: 'welcome_reset',
          role: 'assistant',
          content: "Chat history cleared! Ready for a brand new journey. Where would you like to explore?",
          timestamp: new Date().toISOString(),
        },
      ]);
      setSlots({});
      toast.info('Conversation history cleared');
    } catch {
      toast.error('Failed to clear history');
    }
  };

  return (
    <div className="min-h-screen pt-20 pb-12 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-140px)] min-h-[600px]">
          {/* Left Sidebar: Quick Prompts & Session Memory (4 Cols) */}
          <div className="lg:col-span-4 flex flex-col gap-4 h-full">
            {/* Assistant Profile Card */}
            <div className="glass-card p-5 rounded-2xl border border-white/10 shadow-xl space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary via-emerald-500 to-secondary text-white flex items-center justify-center text-xl shadow-lg shadow-primary/20">
                  <i className="fas fa-wand-magic-sparkles" />
                </div>
                <div>
                  <h3 className="font-extrabold text-foreground text-base">GhumoO AI Assistant</h3>
                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Grounded India Intelligence
                  </span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Powered by Google OR-Tools routing, Gradient Boosting expense forecasts ($R^2 = 0.9559$), and verified Indian tourism datasets.
              </p>
            </div>

            {/* Conversational Memory Slots */}
            {Object.keys(slots).length > 0 && (
              <div className="glass-card p-4 rounded-2xl border border-white/10 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                    <i className="fas fa-brain text-primary" />
                    Trip Context Memory
                  </span>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="text-[10px] text-muted-foreground hover:text-rose-400"
                  >
                    Reset
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {slots.destination && (
                    <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                      <span className="text-muted-foreground block text-[9px]">Destination</span>
                      <strong className="text-foreground">{slots.destination}</strong>
                    </div>
                  )}
                  {slots.duration_days && (
                    <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                      <span className="text-muted-foreground block text-[9px]">Duration</span>
                      <strong className="text-foreground">{slots.duration_days} Days</strong>
                    </div>
                  )}
                  {slots.budget && (
                    <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                      <span className="text-muted-foreground block text-[9px]">Target Budget</span>
                      <strong className="text-emerald-400">₹{slots.budget.toLocaleString()}</strong>
                    </div>
                  )}
                  {slots.travelers && (
                    <div className="p-2 rounded-lg bg-white/5 border border-white/5">
                      <span className="text-muted-foreground block text-[9px]">Travelers</span>
                      <strong className="text-foreground">{slots.travelers} People</strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Quick Action Suggestions */}
            <div className="glass-card p-4 rounded-2xl border border-white/10 flex-1 overflow-y-auto space-y-2 scrollbar-hide">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                Explore Questions
              </span>
              <div className="space-y-1.5">
                {QUICK_PROMPTS.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSend(qp.prompt)}
                    className="w-full p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-primary/40 text-left text-xs transition-all flex items-center gap-2.5 text-foreground"
                  >
                    <i className={`${qp.icon} text-primary text-xs w-4 text-center shrink-0`} />
                    <span className="truncate">{qp.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Main Chat Container (8 Cols) */}
          <div className="lg:col-span-8 glass-card rounded-2xl border border-white/10 shadow-2xl flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
              <div className="flex items-center gap-2">
                <i className="fas fa-comments text-primary text-sm" />
                <h2 className="font-bold text-foreground text-sm">Conversation with GhumoO Assistant</h2>
              </div>
              <button
                type="button"
                onClick={handleClear}
                className="btn-glass px-3 py-1 rounded-xl text-xs flex items-center gap-1.5 text-muted-foreground hover:text-rose-400 hover:border-rose-400/50"
              >
                <i className="fas fa-trash-can text-[10px]" />
                <span>Clear History</span>
              </button>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4 scrollbar-hide text-xs sm:text-sm">
              {messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 border border-primary/30">
                        <i className="fas fa-robot" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] p-4 rounded-2xl ${
                        isUser
                          ? 'bg-primary text-primary-foreground rounded-tr-none shadow-md'
                          : 'bg-white/5 border border-white/10 text-foreground rounded-tl-none shadow-md'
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
                      <span className="text-[10px] opacity-40 block text-right mt-1">
                        {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </motion.div>
                );
              })}

              {isLoading && (
                <div className="flex gap-3 items-center">
                  <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs shrink-0">
                    <i className="fas fa-robot" />
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-muted-foreground flex items-center gap-2 text-xs">
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:0.2s]" />
                    <span className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:0.4s]" />
                    <span className="ml-1 text-[11px]">Synthesizing recommendations & route...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Follow-ups */}
            {suggestedQuestions.length > 0 && (
              <div className="px-4 py-2 border-t border-white/5 flex gap-2 overflow-x-auto scrollbar-hide bg-black/20 shrink-0">
                {suggestedQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="text-xs px-3 py-1 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-muted-foreground hover:text-foreground whitespace-nowrap transition-all"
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
              className="p-4 border-t border-white/10 bg-white/5 flex items-center gap-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything... e.g. 'Plan a 5-day Kerala trip with friends under ₹25,000'"
                className="input-glass flex-1 text-xs sm:text-sm py-2.5 px-4 rounded-xl"
                disabled={isLoading}
                autoFocus
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="btn-travel px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Send</span>
                <i className="fas fa-paper-plane" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiAssistantPage;
