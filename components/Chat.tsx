import React, { useState, useEffect, useRef } from 'react';
import { Language, ChatMessage } from '../types';
import { chatService } from '../services/chatService';

interface ChatWidgetProps {
  lang: Language;
  channelSlug?: string;
}

// --- Badges (Crimson Cyber-HUD) ---
const OwnerBadge = () => (
  <div className="flex items-center justify-center w-4 h-4 rounded bg-[#FF1E42] text-white shrink-0 shadow-[0_0_10px_rgba(255,30,66,0.55)]" title="Broadcaster">
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3">
      <path d="M5 19h14v2H5v-2zm7-13l3.5 7h-7L12 6zM6 17h12l-3-6H9l-3 6z" />
    </svg>
  </div>
);

const ModBadge = () => (
  <div className="flex items-center justify-center w-4 h-4 rounded bg-[#53FC18]/90 text-black shrink-0 shadow-[0_0_8px_rgba(83,252,24,0.45)]" title="Moderator">
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3">
      <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
    </svg>
  </div>
);

const VipBadge = () => (
  <div className="flex items-center justify-center w-4 h-4 rounded bg-[#FF6B81] text-white shrink-0 shadow-[0_0_8px_rgba(255,107,129,0.5)]" title="VIP">
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3">
      <path d="M12 2L2 9l10 13 10-13-10-7z" />
    </svg>
  </div>
);

export const ChatWidget: React.FC<ChatWidgetProps> = ({ lang, channelSlug = 'scove1' }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const autoScrollRef = useRef(true);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const t = {
    title: lang === 'en' ? 'Live Chat' : 'شات البث المباشر',
    connecting: lang === 'en' ? 'Connecting...' : 'جارِ الاتصال بالشات...',
    connected: lang === 'en' ? 'Live' : 'متصل مباشر',
    error: lang === 'en' ? 'Connection Issue' : 'مشكلة اتصال',
    retry: lang === 'en' ? 'Retry' : 'إعادة المحاولة',
    waiting: lang === 'en' ? 'Waiting for live messages...' : 'بانتظار رسائل المشاهدين...',
    joinChat: lang === 'en' ? 'Send a message on Kick' : 'أرسل رسالة عبر كيك',
    jumpBottom: lang === 'en' ? 'New messages ↓' : 'رسائل جديدة ↓',
  };

  useEffect(() => {
    setMessages([]);
    const unbindMessage = chatService.onMessage((msg) => {
      setMessages(prev => {
        if (prev.some(m => m.id === msg.id)) return prev;
        return [...prev, msg].slice(-80);
      });
    });

    const unbindDelete = chatService.onDeleteMessage((msgId) => {
      setMessages(prev => prev.filter(m => m.id !== msgId));
    });

    const unbindStatus = chatService.onStatusChange((connected, error, details) => {
      setIsConnected(connected);
      setConnectionError(!!error);
      setStatusText(details || '');
    });

    chatService.connect(channelSlug);

    return () => {
      unbindMessage();
      unbindDelete();
      unbindStatus();
      chatService.disconnect();
    };
  }, [channelSlug]);

  const isNearBottom = (el: HTMLDivElement) =>
    el.scrollHeight - el.scrollTop - el.clientHeight < 90;

  const pinToBottom = () => {
    const el = chatContainerRef.current;
    if (!el || !autoScrollRef.current) return;
    el.scrollTop = el.scrollHeight;
  };

  const handleScroll = () => {
    const el = chatContainerRef.current;
    if (!el) return;
    const nearBottom = isNearBottom(el);
    autoScrollRef.current = nearBottom;
    setAutoScroll(nearBottom);
  };

  // Keep the newest message in view on new messages, emotes loading, and resizes.
  useEffect(() => {
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(pinToBottom);
    };
    schedule();
    const el = chatContainerRef.current;
    const observer = typeof ResizeObserver !== 'undefined' && el ? new ResizeObserver(schedule) : null;
    if (el && observer) observer.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [messages, autoScroll]);

  // When the user is at the bottom and an emote image finishes loading, scroll again.
  const handleContentLoad = () => {
    if (autoScrollRef.current) pinToBottom();
  };

  const scrollToBottom = () => {
    autoScrollRef.current = true;
    setAutoScroll(true);
    requestAnimationFrame(() => {
      const el = chatContainerRef.current;
      if (!el) return;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    });
  };

  const getBadge = (role: string) => {
    switch (role) {
      case 'owner': return <OwnerBadge />;
      case 'moderator': return <ModBadge />;
      case 'vip': return <VipBadge />;
      default: return null;
    }
  };

  const renderMessage = (content: string) => {
    if (!content) return null;
    const emoteRegex = /\[emote:(\d+):([\w\s\-]+)\]/gi;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    while ((match = emoteRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push(content.substring(lastIndex, match.index));
      }
      const emoteId = match[1];
      const emoteName = match[2];
      parts.push(
        <img
          key={`${match.index}-${emoteId}`}
          src={`https://files.kick.com/emotes/${emoteId}/fullsize`}
          alt={emoteName}
          title={emoteName}
          className="inline-block w-6 h-6 md:w-7 md:h-7 mx-0.5 align-middle object-contain hover:scale-125 transition-transform"
          loading="lazy"
          onLoad={handleContentLoad}
        />
      );
      lastIndex = emoteRegex.lastIndex;
    }

    if (lastIndex < content.length) {
      parts.push(content.substring(lastIndex));
    }

    return parts.length > 0 ? parts : content;
  };

  return (
    <div className="flex flex-col h-full max-h-full min-h-0 w-full bg-[#08080c]/95 backdrop-blur-2xl rounded-2xl overflow-hidden border border-[#FF1E42]/25 shadow-[0_8px_32px_rgba(0,0,0,0.65)] relative isolate group">
      {/* Ambient crimson glow */}
      <div className="absolute -top-10 -end-10 w-36 h-36 bg-[#FF1E42]/12 rounded-full blur-3xl -z-10 pointer-events-none" />
      <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-l from-transparent via-[#FF1E42]/70 to-transparent pointer-events-none" />

      {/* Header */}
      <div className="h-14 shrink-0 bg-black/60 border-b border-white/[0.08] flex items-center justify-between px-4 z-20 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`flex items-center justify-center w-8 h-8 rounded-xl bg-[#FF1E42]/12 border border-[#FF1E42]/30 transition-colors duration-500 shrink-0 ${isConnected ? 'text-[#53FC18]' : connectionError ? 'text-[#FF1E42]' : 'text-white/60'}`}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-white font-black tracking-wide text-xs sm:text-sm truncate">{t.title}</span>
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isConnected ? 'bg-[#53FC18] shadow-[0_0_8px_#53FC18] animate-pulse' : connectionError ? 'bg-[#FF1E42]' : 'bg-[#FF6B81] animate-pulse'}`} />
              <span className="text-[10px] text-white/50 font-bold truncate" dir="auto">
                {isConnected ? t.connected : connectionError ? t.error : (statusText || t.connecting)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-black px-2 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-[#FF6B81]" dir="ltr">@{channelSlug}</span>
          {connectionError && (
            <button
              type="button"
              onClick={() => chatService.connect(channelSlug)}
              className="p-1.5 rounded-lg bg-[#FF1E42]/15 hover:bg-[#FF1E42] text-[#FF6B81] hover:text-white border border-[#FF1E42]/30 transition-colors text-xs flex items-center gap-1"
              title={t.retry}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Chat Messages */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        onLoad={handleContentLoad}
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-1.5 scrollbar-hide bg-gradient-to-b from-[#08080c] via-[#0a080d] to-[#08080c] relative"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8">
            <div className="w-12 h-12 rounded-2xl bg-[#FF1E42]/10 border border-[#FF1E42]/25 flex items-center justify-center mb-3 text-[#FF6B81] animate-pulse">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p className="text-xs font-bold text-white/50">{t.waiting}</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="group/msg flex items-start gap-2 py-1.5 px-2.5 rounded-xl bg-white/[0.02] hover:bg-[#FF1E42]/[0.07] border border-transparent hover:border-[#FF1E42]/20 transition-all duration-200 animate-fade-in-up"
            >
              {(msg.role === 'owner' || msg.role === 'moderator' || msg.role === 'vip') && (
                <div className="mt-1 shrink-0">{getBadge(msg.role)}</div>
              )}
              <div className="flex flex-wrap items-baseline gap-x-1.5 text-[12.5px] md:text-[13px] leading-relaxed break-words min-w-0 w-full">
                <span
                  className="font-black shrink-0 drop-shadow-sm"
                  style={{ color: msg.user.color || '#FF6B81' }}
                  dir="auto"
                >
                  {msg.user.username}:
                </span>
                <span className="text-white/85 font-medium group-hover/msg:text-white transition-colors inline-flex flex-wrap items-center gap-x-1" dir="auto">
                  {renderMessage(msg.content)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Jump to bottom pill when scrolled up */}
      {!autoScroll && messages.length > 0 && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full bg-[#FF1E42] text-white text-[11px] font-black shadow-[0_6px_20px_rgba(255,30,66,0.65)] hover:brightness-110 transition-all"
        >
          {t.jumpBottom}
        </button>
      )}

      {/* Footer CTA to post on Kick */}
      <div className="shrink-0 p-3 border-t border-white/[0.08] bg-black/75 backdrop-blur-md">
        <a
          href={`https://kick.com/${channelSlug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-10 rounded-xl bg-gradient-to-r from-[#FF1E42]/20 via-[#FF1E42]/10 to-[#FF1E42]/20 hover:from-[#FF1E42] hover:to-[#7A091B] border border-[#FF1E42]/40 text-[#FFE4E8] hover:text-white text-xs font-black flex items-center justify-center gap-2 transition-all duration-300 shadow-[0_0_20px_rgba(255,30,66,0.15)] hover:shadow-[0_0_24px_rgba(255,30,66,0.5)]"
        >
          <span>{t.joinChat}</span>
          <svg className={`w-3.5 h-3.5 ${lang === 'ar' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </a>
      </div>
    </div>
  );
};
