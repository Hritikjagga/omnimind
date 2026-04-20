import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Trash2, 
  Layout, 
  Stethoscope, 
  GraduationCap, 
  Users, 
  Sparkles,
  Command,
  ChevronRight,
  Plus,
  Menu,
  X,
  Volume2,
  VolumeX,
  User,
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { sendMessageStream, type Message, type AssistantMode } from './services/geminiService.ts';
import { MessageItem } from './components/MessageItem.tsx';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [mode, setMode] = useState<AssistantMode>('general');
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<number | null>(null);

  const MODES = useMemo(() => ([
    { id: 'general' as AssistantMode, name: 'General', icon: Command, color: 'text-blue-400', desc: 'Universal AI assistance' },
    { id: 'csm' as AssistantMode, name: 'CSM Expert', icon: Users, color: 'text-green-400', desc: 'Customer Success Specialist' },
    { id: 'diagnosis' as AssistantMode, name: 'Diagnostics', icon: Stethoscope, color: 'text-red-400', desc: 'Medical & Technical Analysis' },
    { id: 'education' as AssistantMode, name: 'Educator', icon: GraduationCap, color: 'text-purple-400', desc: 'Learning & Concept Mastery' },
  ]), []);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Throttled auto-scroll
  const scrollToBottom = useCallback(() => {
    if (scrollTimeoutRef.current) return;
    
    scrollTimeoutRef.current = window.requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
      scrollTimeoutRef.current = null;
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, scrollToBottom]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input };
    const assistantPlaceholder: Message = { role: 'model', content: '' };
    
    setMessages(prev => [...prev, userMessage, assistantPlaceholder]);
    setInput('');
    setIsLoading(true);

    let assistantResponse = '';

    try {
      const stream = sendMessageStream([...messages, userMessage], mode);
      let lastUpdate = Date.now();
      const UPDATE_INTERVAL = 32; // ~30fps for smooth text update

      for await (const chunk of stream) {
        assistantResponse += chunk;
        const now = Date.now();
        
        if (now - lastUpdate > UPDATE_INTERVAL) {
          setMessages(prev => {
            const newMessages = [...prev];
            newMessages[newMessages.length - 1] = { 
              ...newMessages[newMessages.length - 1], 
              content: assistantResponse 
            };
            return newMessages;
          });
          lastUpdate = now;
        }
      }

      // Final update to ensure everything is captured
      setMessages(prev => {
        const newMessages = [...prev];
        newMessages[newMessages.length - 1] = { 
          ...newMessages[newMessages.length - 1], 
          content: assistantResponse 
        };
        return newMessages;
      });
    } catch (error) {
      console.error("Stream error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  return (
    <div className="flex h-screen bg-[#0A0A0B] text-zinc-100 font-sans selection:bg-blue-500/30 selection:text-blue-200 overflow-hidden">
      {/* Sidebar Overlay (Mobile) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 w-72 border-r border-zinc-800/50 flex flex-col bg-[#050506] shrink-0 transition-transform duration-300 z-50 lg:relative lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-white">OmniMind</h1>
            </div>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-2 text-zinc-500 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3 px-3">Specializations</p>
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setMode(m.id);
                  setIsSidebarOpen(false);
                }}
                className={cn(
                  "w-full flex flex-col items-start gap-1 p-3 rounded-xl transition-all duration-200 group text-left",
                  mode === m.id 
                    ? "bg-zinc-800/50 text-white shadow-inner" 
                    : "text-zinc-400 hover:bg-zinc-800/30 hover:text-zinc-200"
                )}
              >
                <div className="flex items-center gap-3">
                  <m.icon className={cn("w-4 h-4 transition-transform group-hover:scale-110", m.color)} />
                  <span className="font-medium text-sm">{m.name}</span>
                </div>
                {mode === m.id && (
                  <motion.p 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="text-[11px] text-zinc-500 pl-7 leading-tight"
                  >
                    {m.desc}
                  </motion.p>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto p-6 space-y-3">
          <button
            onClick={() => setAutoSpeak(!autoSpeak)}
            className={cn(
              "w-full flex items-center justify-between p-3 rounded-xl transition-all text-sm",
              autoSpeak ? "bg-blue-500/10 text-blue-400" : "text-zinc-500 hover:text-zinc-400"
            )}
          >
            <div className="flex items-center gap-3">
              {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>Auto-speak</span>
            </div>
            <div className={cn(
              "w-8 h-4 rounded-full relative transition-colors",
              autoSpeak ? "bg-blue-500" : "bg-zinc-800"
            )}>
              <motion.div 
                animate={{ x: autoSpeak ? 16 : 2 }}
                className="absolute top-1 w-2 h-2 bg-white rounded-full"
              />
            </div>
          </button>

          <button
            onClick={clearChat}
            className="w-full flex items-center gap-3 p-3 text-zinc-400 hover:text-red-400 hover:bg-red-400/5 rounded-xl transition-colors text-sm"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear History</span>
          </button>
          
          <div className="pt-6 border-t border-zinc-800/50">
            <div className="flex items-center gap-3 px-3">
              <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center">
                <User className="w-4 h-4 text-zinc-400" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-zinc-200">Prototype V1</span>
                <span className="text-[10px] text-zinc-500 font-mono">Deep Learning Data</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col relative bg-[#0A0A0B]">
        {/* Header (Floating) */}
        <header className="absolute top-0 left-0 right-0 h-16 bg-[#0A0A0B]/80 backdrop-blur-md z-30 border-b border-zinc-800/30 flex items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 text-zinc-400 hover:text-white transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className={cn("w-2 h-2 rounded-full animate-pulse", MODES.find(m => m.id === mode)?.color.replace('text-', 'bg-'))} />
              <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-zinc-400">
                Session Active • {MODES.find(m => m.id === mode)?.name} Mode
              </span>
            </div>
          </div>
        </header>

        {/* Messages */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-8 pt-24 pb-32 space-y-8 no-scrollbar"
        >
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto space-y-8">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-blue-500/20 mb-4"
              >
                <Sparkles className="w-10 h-10 text-white" />
              </motion.div>
              <div className="space-y-4">
                <h2 className="text-4xl font-bold tracking-tight text-white">How can OmniMind help you today?</h2>
                <p className="text-zinc-400 text-lg leading-relaxed">
                  I'm a versatile AI specialized in human-level tasks across various domains. 
                  Select a mode on the left or start a general query below.
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 w-full">
                {[
                  "Help me with clinical diagnosis",
                  "Create a lesson plan for calculus",
                  "How to improve customer retention?",
                  "Debug this React component"
                ].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => { setInput(prompt); }}
                    className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-left text-zinc-300 hover:border-blue-500/50 hover:bg-zinc-800 transition-all group"
                  >
                    <p className="text-sm font-medium mb-1 group-hover:text-blue-400">{prompt}</p>
                    <div className="flex items-center gap-1 text-[10px] text-zinc-500 font-mono">
                      <span>Quick Action</span>
                      <ChevronRight className="w-2 h-2" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-12">
              <AnimatePresence mode="popLayout">
                {messages.map((msg, i) => (
                  <MessageItem 
                    key={i} 
                    msg={msg} 
                    isLast={i === messages.length - 1}
                    isLoading={isLoading}
                    autoSpeak={autoSpeak}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="absolute bottom-0 left-0 right-0 p-8 pt-0 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B] to-transparent">
          <div className="max-w-4xl mx-auto">
            <form 
              onSubmit={handleSubmit}
              className="relative group h-14"
            >
              <div className="absolute inset-0 bg-blue-500/20 blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
              <div className="relative h-full flex items-center bg-zinc-900/80 backdrop-blur-xl border border-zinc-800 group-focus-within:border-blue-500/50 rounded-2xl overflow-hidden transition-all duration-300">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Message OmniMind in ${mode} mode...`}
                  className="flex-1 bg-transparent px-6 py-4 text-[15px] outline-none placeholder:text-zinc-600 text-zinc-100"
                  disabled={isLoading}
                />
                <div className="flex items-center gap-2 pr-4">
                  <button
                    type="button"
                    className="p-2 text-zinc-500 hover:text-zinc-300 transition-colors"
                    title="Upload context"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    className={cn(
                      "p-2.5 rounded-xl transition-all shadow-lg",
                      input.trim() && !isLoading 
                        ? "bg-blue-600 text-white hover:bg-blue-500 hover:scale-105 active:scale-95" 
                        : "bg-zinc-800 text-zinc-600 cursor-not-allowed"
                    )}
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </form>
            <p className="mt-4 text-center text-[10px] text-zinc-600 font-mono tracking-tighter">
              OMNIMIND AI PROTOCOL • SECURE END-TO-END • DEEP LEARNING ARCHITECTURE
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
