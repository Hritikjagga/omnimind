import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Volume2, Loader2, Gauge } from 'lucide-react';
import { generateSpeech, pcmBase64ToWavBlobUrl } from '../services/geminiService.ts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface MessageAudioPlayerProps {
  text: string;
  autoPlay?: boolean;
}

const SPEEDS = [1, 1.25, 1.5, 2];

export const MessageAudioPlayer: React.FC<MessageAudioPlayerProps> = ({ text, autoPlay }) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const initAudio = useCallback(async () => {
    if (audioUrl) return audioUrl;
    
    setStatus('loading');
    try {
      // Clean up text if needed for smoother TTS
      const cleanText = text
        .replace(/[*#`_~>]/g, '') // Stripping more markdown
        .replace(/\[.*?\]\(.*?\)/g, '') // Stripping links
        .trim();
        
      if (!cleanText) {
        setStatus('idle');
        return null;
      }

      const base64 = await generateSpeech(cleanText);
      if (!base64) throw new Error('No audio data received');
      
      const url = pcmBase64ToWavBlobUrl(base64);
      setAudioUrl(url);
      setStatus('idle');
      return url;
    } catch (err) {
      console.error("Audio Init Error:", err);
      setStatus('error');
      // Auto-revert to idle after 3 seconds so user can try again
      setTimeout(() => setStatus(prev => prev === 'error' ? 'idle' : prev), 3000);
      return null;
    }
  }, [text, audioUrl]);

  const handlePlay = async () => {
    let currentUrl = audioUrl;
    if (!currentUrl) {
      currentUrl = await initAudio();
    }
    
    if (currentUrl && audioRef.current) {
      audioRef.current.playbackRate = speed;
      audioRef.current.play();
      setStatus('playing');
    }
  };

  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setStatus('paused');
    }
  };

  const cycleSpeed = () => {
    const nextIdx = (SPEEDS.indexOf(speed) + 1) % SPEEDS.length;
    const nextSpeed = SPEEDS[nextIdx];
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  useEffect(() => {
    if (autoPlay && status === 'idle' && !audioUrl) {
      handlePlay();
    }
  }, [autoPlay, audioUrl, status, handlePlay]);

  return (
    <div className="flex items-center gap-3 bg-zinc-900/50 border border-zinc-800 rounded-full px-3 py-1.5 mt-2 w-fit group/player transition-all duration-300 hover:border-zinc-700">
      <audio 
        ref={audioRef} 
        src={audioUrl || undefined} 
        onEnded={() => setStatus('idle')}
        onPlay={() => setStatus('playing')}
        onPause={() => setStatus('paused')}
      />
      
      <div className="flex items-center gap-1">
        {status === 'loading' ? (
          <div className="p-1">
            <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
          </div>
        ) : status === 'playing' ? (
          <button 
            onClick={handlePause}
            className="p-1.5 hover:bg-zinc-800 rounded-full transition-all text-blue-400 hover:scale-110 active:scale-95"
            title="Pause"
          >
            <Pause className="w-4 h-4 fill-current" />
          </button>
        ) : (
          <button 
            onClick={handlePlay}
            className="p-1.5 hover:bg-zinc-800 rounded-full transition-all text-zinc-400 hover:text-white hover:scale-110 active:scale-95"
            title="Play"
          >
            <Play className="w-4 h-4 fill-current" />
          </button>
        )}
      </div>

      <div className="h-4 w-[1px] bg-zinc-800" />

      <div className="flex items-center gap-2">
        <Volume2 className="w-3.5 h-3.5 text-zinc-500" />
        <input 
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            setVolume(v);
            if (audioRef.current) audioRef.current.volume = v;
          }}
          className="w-12 sm:w-16 h-1 bg-zinc-800 rounded-full appearance-none accent-blue-500 cursor-pointer overflow-hidden"
          title="Volume"
        />
      </div>

      <div className="h-4 w-[1px] bg-zinc-800" />

      <button
        onClick={cycleSpeed}
        onMouseEnter={() => setShowSpeed(true)}
        onMouseLeave={() => setShowSpeed(false)}
        className={cn(
          "flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold font-mono transition-all",
          speed > 1 ? "bg-blue-500/10 text-blue-400" : "text-zinc-500 hover:text-zinc-300"
        )}
        title="Playback Speed"
      >
        <Gauge className="w-3 h-3" />
        <span>{speed}x</span>
      </button>

      {status === 'error' && (
        <span className="text-[10px] text-red-500 font-mono animate-pulse">ERR</span>
      )}
    </div>
  );
};
