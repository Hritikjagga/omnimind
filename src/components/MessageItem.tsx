import React, { memo } from 'react';
import { motion } from 'motion/react';
import { User, Bot } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { MessageAudioPlayer } from './MessageAudioPlayer.tsx';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Message } from '../services/geminiService.ts';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface MessageItemProps {
  msg: Message;
  isLast: boolean;
  isLoading: boolean;
  autoSpeak: boolean;
}

export const MessageItem = memo(({ msg, isLast, isLoading, autoSpeak }: MessageItemProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      layout="position"
      className={cn(
        "flex gap-4 sm:gap-6",
        msg.role === 'user' ? "flex-row-reverse" : "flex-row"
      )}
    >
      <div className={cn(
        "w-8 h-8 sm:w-10 sm:h-10 rounded-xl shrink-0 flex items-center justify-center border transition-all",
        msg.role === 'user' 
          ? "bg-zinc-900 border-zinc-800 text-zinc-400 shadow-lg" 
          : "bg-gradient-to-br from-blue-600 to-indigo-700 border-transparent text-white shadow-lg shadow-blue-500/10"
      )}>
        {msg.role === 'user' ? <User className="w-4 h-4 sm:w-5 sm:h-5" /> : <Bot className="w-4 h-4 sm:w-5 sm:h-5" />}
      </div>
      
      <div className={cn(
        "flex flex-col max-w-[85%] group",
        msg.role === 'user' ? "items-end" : "items-start"
      )}>
        <div className={cn(
          "rounded-2xl px-4 py-3 sm:px-6 sm:py-4 text-[14px] sm:text-[15px] leading-relaxed shadow-sm relative",
          msg.role === 'user' 
            ? "bg-zinc-800 text-zinc-100 border border-zinc-700/50" 
            : "bg-transparent text-zinc-200"
        )}>
          {msg.role === 'model' ? (
            <div className="prose prose-invert prose-p:leading-relaxed prose-pre:bg-zinc-950 prose-pre:border prose-pre:border-zinc-800 max-w-none space-y-4">
              <ReactMarkdown>{msg.content}</ReactMarkdown>
              
              {msg.content && (
                <div className="pt-2">
                  <MessageAudioPlayer 
                    text={msg.content} 
                    autoPlay={autoSpeak && isLast && !isLoading}
                  />
                </div>
              )}

              {isLoading && isLast && !msg.content && (
                <div className="flex gap-1.5 mt-2">
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0 }} className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                </div>
              )}
            </div>
          ) : (
            msg.content
          )}
        </div>
      </div>
    </motion.div>
  );
});

MessageItem.displayName = 'MessageItem';
