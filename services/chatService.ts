import Pusher from 'pusher-js';
import { ChatMessage } from '../types';
import { kickFetch } from '../utils/kickApi';

type MessageCallback = (message: ChatMessage) => void;
type StatusCallback = (isConnected: boolean, error?: boolean, details?: string) => void;

// Kick moved chat to a new Pusher app (late 2026). The old public key
// (32cbd69e4b950bf97679) is rejected with "App key not in this cluster".
const KICK_PUSHER_KEY = '34bf7a0ff419a2a775b9';
const KICK_PUSHER_CLUSTER = 'us2';

const getRoleFromIdentity = (identity: any): 'owner' | 'moderator' | 'vip' | 'user' => {
  if (!identity || !identity.badges) return 'user';
  const badges = identity.badges;
  if (badges.some((b: any) => b.type === 'broadcaster')) return 'owner';
  if (badges.some((b: any) => b.type === 'moderator')) return 'moderator';
  if (badges.some((b: any) => b.type === 'vip')) return 'vip';
  return 'user';
};

class ChatService {
  private isConnected: boolean = false;
  private listeners: MessageCallback[] = [];
  private deleteListeners: ((id: string) => void)[] = [];
  private statusListeners: StatusCallback[] = [];
  private pusher: any = null;
  private channel: any = null;
  private connectionId = 0;

  private KNOWN_CHATROOM_IDS: Record<string, { chatroomId: number; channelId: number }> = {
    scove1: { chatroomId: 31476122, channelId: 31764443 },
  };


  async getChannelIds(channelSlug: string): Promise<{ chatroomId: number; channelId?: number } | null> {
    const slug = channelSlug.toLowerCase().trim();

    if (this.KNOWN_CHATROOM_IDS[slug]) {
      return this.KNOWN_CHATROOM_IDS[slug];
    }

    const cachedId = localStorage.getItem(`kick_chatroom_id_${slug}`);
    if (cachedId) {
      return { chatroomId: parseInt(cachedId, 10) };
    }

    try {
      const data = await kickFetch(`https://kick.com/api/v2/channels/${slug}`);
      const chatroomId = data?.chatroom?.id || data?.id || null;
      const channelId = data?.id || undefined;
      if (chatroomId) {
        localStorage.setItem(`kick_chatroom_id_${slug}`, chatroomId.toString());
        return { chatroomId, channelId };
      }
    } catch {}

    const proxies = [
      `https://kick.com/api/v2/channels/${slug}`,
      `https://kick.com/api/v1/channels/${slug}`,
      `https://api.allorigins.win/get?url=${encodeURIComponent(`https://kick.com/api/v2/channels/${slug}`)}`,
      `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(`https://kick.com/api/v2/channels/${slug}`)}`,
    ];

    try {
      const result = await Promise.any(
        proxies.map(async (proxyUrl) => {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 8000);
          const response = await fetch(proxyUrl, { signal: controller.signal });
          clearTimeout(timeoutId);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const rawData = await response.json();
          const data = proxyUrl.includes('allorigins') ? JSON.parse(rawData.contents) : rawData;
          const chatroomId = data?.chatroom?.id || data?.id || null;
          const channelId = data?.id || undefined;
          if (chatroomId) {
            localStorage.setItem(`kick_chatroom_id_${slug}`, chatroomId.toString());
            return { chatroomId, channelId };
          }
          throw new Error('No ID found');
        })
      );
      if (result) return result;
    } catch {}

    return null;
  }

  private emitMessage(data: any) {
    const message: ChatMessage = {
      id: data.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      user: {
        id: String(data.sender?.id || data.user_id || '0'),
        username: data.sender?.username || data.username || 'Unknown',
        color: data.sender?.identity?.color || '#FF6B81',
        avatar: data.sender?.profile_pic || '',
      },
      content: data.content || '',
      role: getRoleFromIdentity(data.sender?.identity),
      timestamp: Date.now(),
    };

    this.listeners.forEach((cb) => {
      try {
        cb(message);
      } catch {}
    });
  }

  async connect(channelSlug: string = 'scove1') {
    const slug = channelSlug.toLowerCase().trim();
    this.disconnect();
    const myConnectionId = this.connectionId;

    this.notifyStatus(false, false, `جاري الاتصال بشات ${slug}...`);

    try {
      const ids = await this.getChannelIds(slug);
      if (this.connectionId !== myConnectionId) return;

      if (!ids?.chatroomId) {
        throw new Error(`لم يتم العثور على القناة: ${slug}`);
      }

      const { chatroomId, channelId } = ids;

      // Pre-load recent messages if available (non-blocking)
      if (channelId) {
        kickFetch(`https://kick.com/api/v2/channels/${channelId}/messages`)
          .then((res) => {
            if (this.connectionId !== myConnectionId) return;
            const msgs = res?.data?.messages;
            if (Array.isArray(msgs) && msgs.length > 0) {
              [...msgs].reverse().slice(-30).forEach((m: any) => this.emitMessage(m));
            }
          })
          .catch(() => {});
      }

      const PusherClient = (Pusher as any).default || Pusher;
      this.pusher = new PusherClient(KICK_PUSHER_KEY, {
        cluster: KICK_PUSHER_CLUSTER,
        forceTLS: true,
        disableStats: true,
        enabledTransports: ['ws', 'wss'],
      });

      this.channel = this.pusher.subscribe(`chatrooms.${chatroomId}.v2`);

      this.channel.bind('pusher:subscription_succeeded', () => {
        if (this.connectionId !== myConnectionId) return;
        this.isConnected = true;
        this.notifyStatus(true, false, 'متصل مباشر');
      });

      this.channel.bind('pusher:subscription_error', () => {
        if (this.connectionId !== myConnectionId) return;
        this.isConnected = false;
        this.notifyStatus(false, true, 'تعذر الاشتراك في غرفة الشات');
      });

      this.channel.bind('App\\Events\\ChatMessageEvent', (data: any) => {
        this.emitMessage(data);
      });

      this.channel.bind('App\\Events\\MessageDeletedEvent', (data: any) => {
        const messageId = data?.message?.id;
        if (messageId) {
          this.deleteListeners.forEach((cb) => cb(messageId));
        }
      });

      // Pusher reconnects on its own after a drop; re-subscribe so messages keep flowing.
      this.pusher.connection.bind('connected', () => {
        if (this.connectionId !== myConnectionId) return;
        if (this.channel && !this.channel.subscribed) {
          try { this.channel.subscribe(); } catch {}
        }
        this.isConnected = true;
        this.notifyStatus(true, false, `متصل مباشر`);
      });

      this.pusher.connection.bind('state_change', (states: { previous: string; current: string }) => {
        if (this.connectionId !== myConnectionId) return;
        if (states.current === 'connected') {
          this.isConnected = true;
          this.notifyStatus(true, false, 'متصل مباشر');
        } else if (states.current === 'connecting' || states.current === 'initialized') {
          this.isConnected = false;
          this.notifyStatus(false, false, 'جاري الاتصال بالشات...');
        } else if (states.current === 'unavailable' || states.current === 'failed') {
          this.isConnected = false;
          this.notifyStatus(false, true, 'تعذر الاتصال بسيرفر الشات');
          // 'failed' is terminal for Pusher, so rebuild the connection.
          if (states.current === 'failed' && this.connectionId === myConnectionId) {
            setTimeout(() => {
              if (this.connectionId === myConnectionId) this.connect(slug);
            }, 3000);
          }
        }
      });

      this.pusher.connection.bind('error', (err: any) => {
        if (this.connectionId !== myConnectionId) return;
        console.warn('[ChatService] Pusher notice:', err);
        const state = this.pusher?.connection?.state;
        if (state === 'failed' || state === 'unavailable') {
          this.notifyStatus(false, true, 'مشكلة في الاتصال بسيرفر الشات');
        }
      });
    } catch (error: any) {
      if (this.connectionId !== myConnectionId) return;
      this.notifyStatus(false, true, error?.message || 'مشكلة اتصال');
    }
  }

  onMessage(callback: MessageCallback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter((cb) => cb !== callback);
    };
  }

  onDeleteMessage(callback: (id: string) => void) {
    this.deleteListeners.push(callback);
    return () => {
      this.deleteListeners = this.deleteListeners.filter((cb) => cb !== callback);
    };
  }

  clearListeners() {
    this.listeners = [];
    this.deleteListeners = [];
  }

  onStatusChange(callback: StatusCallback) {
    this.statusListeners.push(callback);
    return () => {
      this.statusListeners = this.statusListeners.filter((cb) => cb !== callback);
    };
  }

  private notifyStatus(connected: boolean, error: boolean, details: string) {
    this.statusListeners.forEach((cb) => cb(connected, error, details));
  }

  disconnect() {
    this.connectionId++;
    if (this.channel) {
      try {
        this.channel.unbind_all();
        this.channel.unsubscribe();
      } catch {}
      this.channel = null;
    }
    if (this.pusher) {
      try {
        this.pusher.unbind_all();
        this.pusher.disconnect();
      } catch {}
      this.pusher = null;
    }
    this.isConnected = false;
  }
}

export const chatService = new ChatService();
