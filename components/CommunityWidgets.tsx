import React, { useState, useEffect, useRef } from 'react';
import { XIcon, DiscordIcon } from './Icons';
import { Language } from '../types';

interface CommunityWidgetsProps {
   lang: Language;
}

/* ============ 3D tilt engine (pointer-fine only, GPU transforms) ============ */
function useTilt(max = 9) {
   const ref = useRef<HTMLDivElement>(null);
   const fine = useRef(false);
   const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 20, on: false });
   useEffect(() => {
      fine.current =
         window.matchMedia('(pointer: fine)').matches &&
         !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   }, []);
   const move = (e: React.PointerEvent) => {
      if (!fine.current || !ref.current) return;
      const r = ref.current.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      setTilt({ ry: (px - 0.5) * max * 2, rx: (0.5 - py) * max * 2, gx: px * 100, gy: py * 100, on: true });
   };
   const leave = () => setTilt((s) => ({ ...s, rx: 0, ry: 0, on: false }));
   return { ref, tilt, move, leave };
}

const tiltStyle = (tilt: { rx: number; ry: number; on: boolean }): React.CSSProperties => ({
   transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.on ? 1.015 : 1})`,
   transition: tilt.on ? 'transform 0.12s ease-out' : 'transform 0.6s cubic-bezier(0.16,1,0.3,1)',
   transformStyle: 'preserve-3d',
   willChange: 'transform',
});

const CardSkeleton: React.FC<{ glow: string }> = ({ glow }) => (
   <div className="w-full rounded-[26px] border border-white/10 bg-[#0a0a0f]/80 backdrop-blur-xl p-5 animate-pulse" aria-hidden="true">
      <div className="h-20 rounded-2xl bg-white/[0.06]" />
      <div className="flex items-center gap-3 mt-4">
         <div className="w-14 h-14 rounded-2xl" style={{ background: glow }} />
         <div className="flex-1">
            <div className="h-4 rounded-lg bg-white/10 w-2/3" />
            <div className="h-3 rounded-lg bg-white/[0.07] w-1/3 mt-2" />
         </div>
      </div>
      <div className="h-12 rounded-2xl bg-white/[0.06] mt-4" />
   </div>
);

/* ============================ X — SCOVE (@SCOVE_) ============================ */
const X_HANDLE = 'SCOVE_';
const X_URL = 'https://x.com/SCOVE_';
const X_AVATAR_FALLBACK = '/scove1-logo.webp';
const X_BANNER_FALLBACK = '/scove1-banner.png';
const X_CACHE_KEY = 'scove_x_profile_v1';

interface XLive {
   name: string;
   handle: string;
   bio: string;
   location: string;
   joined: string;
   website: string;
   followers: number;
   following: number;
   tweets: number;
   likes: number;
   avatar: string;
   banner: string;
   verified: boolean;
}

const X_FALLBACK: XLive = {
   name: 'SCOVE | عبدالرحمن',
   handle: X_HANDLE,
   bio: 'ستريمر سعودي على كيك ومن إدارة لفل ون — بثوث يومية، تحديات وسهرات ما تنسى.',
   location: '',
   joined: '',
   website: 'kick.com/scove1',
   followers: 13710,
   following: 249,
   tweets: 1442,
   likes: 342,
   avatar: X_AVATAR_FALLBACK,
   banner: X_BANNER_FALLBACK,
   verified: true,
};

const joinedLabel = (raw: unknown, isRTL: boolean) => {
   if (typeof raw !== 'string' && typeof raw !== 'number') return '';
   const d = new Date(raw);
   if (isNaN(d.getTime())) return '';
   return new Intl.DateTimeFormat(isRTL ? 'ar' : 'en', { month: 'long', year: 'numeric' }).format(d);
};

const fmtCompact = (n: number) =>
   n <= 0 ? '—' : n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : `${n}`;

const fmtFull = (n: number) => (n > 0 ? n.toLocaleString('en-US') : '—');

const loadXWidgets = (): Promise<any> =>
   new Promise((resolve, reject) => {
      const w = window as any;
      if (w.twttr?.widgets) { resolve(w.twttr); return; }
      const existing = document.getElementById('twitter-wjs') as HTMLScriptElement | null;
      if (existing) {
         if ((existing as any).dataset?.loaded === '1') { reject(new Error('widgets failed')); return; }
         existing.addEventListener('load', () => resolve((window as any).twttr));
         existing.addEventListener('error', () => reject(new Error('widgets failed')));
         return;
      }
      const s = document.createElement('script');
      s.id = 'twitter-wjs';
      s.src = 'https://platform.twitter.com/widgets.js';
      s.async = true;
      s.onload = () => resolve((window as any).twttr);
      s.onerror = () => reject(new Error('widgets failed'));
      document.head.appendChild(s);
   });

const readXCache = (): XLive | null => {
   try {
      const raw = localStorage.getItem(X_CACHE_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return null;
      return {
         ...X_FALLBACK,
         ...p,
         followers: Number(p.followers) || X_FALLBACK.followers,
         following: Number(p.following) || X_FALLBACK.following,
         tweets: Number(p.tweets) || X_FALLBACK.tweets,
         likes: Number(p.likes) || X_FALLBACK.likes,
      };
   } catch { return null; }
};

export const XWidget: React.FC<CommunityWidgetsProps> = ({ lang }) => {
   const [data, setData] = useState<XLive>(() => readXCache() || X_FALLBACK);
   const [loading, setLoading] = useState(true);
   const [feedState, setFeedState] = useState<'loading' | 'ready' | 'failed'>('loading');
   const feedRef = useRef<HTMLDivElement>(null);
   const { ref, tilt, move, leave } = useTilt(9);
   const isRTL = lang === 'ar';

   useEffect(() => {
      let dead = false;
      const applyProfile = (u: any) => {
         if (!u) return false;
         const websiteRaw = u.website?.display_url || u.website?.url || (typeof u.website === 'string' ? u.website : '');
         const next: XLive = {
            name: u.name || u.screen_name || X_FALLBACK.name,
            handle: u.screen_name || X_HANDLE,
            bio: String(u.description || '').trim() || X_FALLBACK.bio,
            location: u.location || '',
            joined: String(u.joined ?? u.joined_at ?? ''),
            website: websiteRaw || X_FALLBACK.website,
            followers: Number(u.followers ?? u.followers_count) || X_FALLBACK.followers,
            following: Number(u.following ?? u.friends) || X_FALLBACK.following,
            tweets: Number(u.tweets ?? u.statuses ?? u.tweet_count) || X_FALLBACK.tweets,
            likes: Number(u.likes) || X_FALLBACK.likes,
            avatar: String(u.avatar_url || u.avatar || X_FALLBACK.avatar).replace('_normal.', '_400x400.'),
            banner: (u.banner_url || u.banner) ? `${u.banner_url || u.banner}/1500x500` : X_BANNER_FALLBACK,
            verified: Boolean(u.verification?.verified ?? u.verified ?? true),
         };
         setData(next);
         try { localStorage.setItem(X_CACHE_KEY, JSON.stringify(next)); } catch {}
         return true;
      };
      const fetchX = async () => {
         try {
            const res = await fetch(`/api/x?handle=${X_HANDLE}`);
            if (res.ok) {
               const j = await res.json();
               if (!dead && applyProfile(j?.profile)) { setLoading(false); return; }
            }
         } catch { /* try direct */ }
         try {
            const res = await fetch(`https://api.fxtwitter.com/${X_HANDLE}`);
            if (res.ok) {
               const j = await res.json();
               if (!dead && applyProfile(j?.user)) { setLoading(false); return; }
            }
         } catch { /* keep cached/fallback */ }
         if (!dead) setLoading(false);
      };
      fetchX();
      const interval = setInterval(fetchX, 2 * 60 * 1000);
      return () => { dead = true; clearInterval(interval); };
   }, []);

   // Official X timeline embed (real posts). If it cannot load, the card shows a compact link block.
   useEffect(() => {
      const el = feedRef.current;
      if (loading || !el) return;
      let dead = false;
      setFeedState('loading');
      el.innerHTML = '';
      const failTimer = setTimeout(() => { if (!dead) setFeedState((s) => (s === 'ready' ? s : 'failed')); }, 25000);
      loadXWidgets()
         .then((twttr) => {
            if (dead || !feedRef.current || !twttr?.widgets?.createTimeline) {
               clearTimeout(failTimer);
               if (!dead) setFeedState('failed');
               return;
            }
            const width = Math.max(250, Math.floor(feedRef.current.clientWidth || 420));
            return twttr.widgets
               .createTimeline(
                  { sourceType: 'profile', screenName: X_HANDLE },
                  feedRef.current,
                  { theme: 'dark', chrome: 'noheader,nofooter,transparent', dnt: true, tweetLimit: 4, width }
               )
               .then((node: any) => {
                  clearTimeout(failTimer);
                  if (dead) return;
                  setFeedState(node ? 'ready' : 'failed');
               });
         })
         .catch(() => { clearTimeout(failTimer); if (!dead) setFeedState('failed'); });
      return () => { dead = true; clearTimeout(failTimer); };
   }, [loading]);

   if (loading) return <CardSkeleton glow="rgba(255,30,66,0.28)" />;

   const joined = joinedLabel(data.joined, isRTL);
   const stats = [
      { v: fmtCompact(data.followers), full: fmtFull(data.followers), l: lang === 'en' ? 'Followers' : 'متابع' },
      { v: fmtCompact(data.following), full: fmtFull(data.following), l: lang === 'en' ? 'Following' : 'يتابع' },
      { v: fmtCompact(data.tweets), full: fmtFull(data.tweets), l: lang === 'en' ? 'Posts' : 'تغريدة' },
      { v: fmtCompact(data.likes), full: fmtFull(data.likes), l: lang === 'en' ? 'Likes' : 'إعجاب' },
   ];

   return (
      <div className="perspective-1000 h-full">
         <div
            ref={ref}
            onPointerMove={move}
            onPointerLeave={leave}
            style={tiltStyle(tilt)}
            className="group relative h-full rounded-[26px] p-[1.5px] bg-gradient-to-b from-white/45 via-[#FF1E42]/40 to-white/[0.06] shadow-[0_24px_70px_-20px_rgba(255,30,66,0.42)]"
         >
            <div className="relative h-full rounded-[24.5px] bg-[#08080c]/95 backdrop-blur-xl overflow-hidden flex flex-col">
               <div
                  className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-10"
                  style={{
                     opacity: tilt.on ? 1 : 0,
                     background: `radial-gradient(420px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,30,66,0.16), transparent 65%)`,
                  }}
               />

               {/* banner */}
               <div className="relative h-28 sm:h-36 overflow-hidden shrink-0 bg-black">
                  <img
                     src={data.banner}
                     alt="SCOVE X banner"
                     onError={(e) => { (e.target as HTMLImageElement).src = X_BANNER_FALLBACK; }}
                     className="absolute inset-0 w-full h-full object-cover scale-105 group-hover:scale-110 transition-transform duration-[2.5s] ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#08080c]/55 via-transparent to-[#08080c]" />
                  <span className="absolute top-3 start-3 inline-flex items-center gap-2 h-7 px-2.5 rounded-lg bg-black/60 backdrop-blur border border-white/15 text-white/85">
                     <span className="led bg-[#FF1E42] animate-pulse shadow-[0_0_8px_#FF1E42]" />
                     <span className="kicker" dir="ltr">X • TIMELINE</span>
                  </span>
                  <span className="absolute top-3 end-3 inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-white text-black text-[10px] font-black tracking-[0.16em]" dir="ltr">
                     <XIcon className="w-3.5 h-3.5" />
                     @{data.handle}
                  </span>
               </div>

               {/* identity */}
               <div className="relative px-5 -mt-9 flex items-end gap-3">
                  <div className="relative shrink-0">
                     <div className="relative w-[68px] h-[68px] rounded-full overflow-hidden border-2 border-[#FF1E42]/75 ring-4 ring-[#08080c] bg-black shadow-[0_14px_32px_rgba(0,0,0,0.65)]">
                        <img src={data.avatar} alt="SCOVE X avatar" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = X_AVATAR_FALLBACK; }} />
                     </div>
                     <span className="absolute -bottom-0.5 -end-0.5 w-7 h-7 rounded-full bg-[#FF1E42] border-4 border-[#08080c] flex items-center justify-center">
                        <XIcon className="w-3 h-3 text-white" />
                     </span>
                  </div>
                  <div className="min-w-0 flex-1 pb-1">
                     <h3 className="text-base sm:text-lg font-black text-white leading-tight flex items-center gap-1.5">
                        <span className="truncate">{data.name}</span>
                        {data.verified && (
                           <svg className="w-4 h-4 text-[#FF1E42] shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 2.4 3.4-.5 1 3.3 3 1.6-1.4 3.2 1.4 3.2-3 1.6-1 3.3-3.4-.5L12 22l-2.4-2.4-3.4.5-1-3.3-3-1.6L3.6 12 2.2 8.8l3-1.6 1-3.3 3.4.5L12 2zm-1.1 12.4l4.5-4.5-1.4-1.4-3.1 3.1-1.5-1.5-1.4 1.4 2.9 2.9z" /></svg>
                        )}
                     </h3>
                     <p className="text-[11px] text-white/45 font-bold" dir="ltr">@{data.handle}</p>
                  </div>
                  <div className="text-end shrink-0 pb-1">
                     <span className="jersey block text-3xl sm:text-4xl text-white leading-none" dir="ltr">{fmtCompact(data.followers)}</span>
                     <span className="kicker block text-[#FF6B81] mt-1">{lang === 'en' ? 'followers' : 'متابع'}</span>
                  </div>
               </div>

               {/* bio + chips */}
               <div className="px-5 mt-3">
                  <p className="text-[12px] leading-relaxed text-white/70 font-medium">{data.bio}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                     {data.website && (
                        <a href={data.website.startsWith('http') ? data.website : `https://${data.website}`} target="_blank" rel="noopener noreferrer"
                           className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-[#FF1E42]/12 border border-[#FF1E42]/30 text-[10.5px] font-black text-[#FFE4E8] hover:bg-[#FF1E42]/25 transition-colors" dir="ltr">
                           <svg className="w-3 h-3 text-[#FF6B81]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                           {data.website}
                        </a>
                     )}
                     {joined && (
                        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-white/[0.05] border border-white/10 text-[10.5px] font-bold text-white/55">
                           <svg className="w-3 h-3 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                           {lang === 'en' ? `Joined ${joined}` : `انضم ${joined}`}
                        </span>
                     )}
                  </div>
               </div>

               {/* stats */}
               <div className="px-5 mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {stats.map((s, i) => (
                     <div key={i} className="rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2.5 text-center" title={s.full}>
                        <span className="jersey block text-base sm:text-lg text-white leading-none" dir="ltr">{s.v}</span>
                        <span className="kicker block mt-1 text-white/40">{s.l}</span>
                     </div>
                  ))}
               </div>

               {/* posts */}
               <div className="px-5 mt-4 relative flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between gap-2 mb-2">
                     <p className="inline-flex items-center gap-2 kicker text-white/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FF1E42] animate-pulse shadow-[0_0_8px_#FF1E42]" />
                        {lang === 'en' ? 'LATEST POSTS' : 'أحدث التغريدات'}
                     </p>
                     <a href={X_URL} target="_blank" rel="noopener noreferrer" className="text-[10px] font-black text-[#FF8599] hover:text-white transition-colors">
                        {lang === 'en' ? 'View all' : 'عرض الكل'} ↗
                     </a>
                  </div>

                  <div className="relative rounded-2xl border border-white/10 bg-black/40 overflow-hidden">
                     {/* loading skeleton */}
                     {feedState === 'loading' && (
                        <div className="p-3.5 space-y-3" aria-hidden="true">
                           {[0, 1, 2].map((i) => (
                              <div key={i} className="flex items-start gap-2.5 animate-pulse">
                                 <div className="w-8 h-8 rounded-full bg-white/[0.06] shrink-0" />
                                 <div className="flex-1 space-y-1.5">
                                    <div className="h-2.5 w-24 rounded bg-white/[0.08]" />
                                    <div className="h-2.5 w-full rounded bg-white/[0.05]" />
                                    <div className="h-2.5 w-2/3 rounded bg-white/[0.05]" />
                                 </div>
                              </div>
                           ))}
                        </div>
                     )}
                     {/* embedded official timeline */}
                     <div
                        ref={feedRef}
                        className={`w-full overflow-y-auto scrollbar-hide ${feedState === 'ready' ? 'min-h-[300px] max-h-[420px]' : 'hidden'}`}
                     />
                     {/* compact fallback */}
                     {feedState === 'failed' && (
                        <a href={X_URL} target="_blank" rel="noopener noreferrer"
                           className="flex items-center gap-3 p-3.5 group/feed hover:bg-white/[0.04] transition-colors">
                           <span className="w-10 h-10 rounded-xl bg-[#FF1E42]/12 border border-[#FF1E42]/35 flex items-center justify-center shrink-0 text-white">
                              <XIcon className="w-4 h-4" />
                           </span>
                           <span className="min-w-0 flex-1">
                              <span className="block text-[12px] font-black text-white">@{data.handle} على X</span>
                              <span className="block text-[10.5px] text-white/45 font-bold mt-0.5">
                                 {lang === 'en' ? 'Open the account to see the latest posts' : 'افتح الحساب لمشاهدة أحدث التغريدات'}
                              </span>
                           </span>
                           <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-black px-3 py-2 rounded-lg bg-white/[0.06] border border-white/15 text-white group-hover/feed:bg-[#FF1E42] group-hover/feed:border-[#FF1E42] transition-colors">
                              {lang === 'en' ? 'Open' : 'فتح'}
                              <svg className={`w-3 h-3 ${isRTL ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                           </span>
                        </a>
                     )}
                  </div>
               </div>

               {/* CTA */}
               <div className="px-5 pt-4 pb-5 mt-4">
                  <a
                     href={X_URL}
                     target="_blank"
                     rel="noopener noreferrer"
                     aria-label={lang === 'en' ? 'Follow on X' : 'تابع على X'}
                     className="w-full min-h-[50px] rounded-2xl inline-flex items-center justify-center gap-2.5 bg-white text-black font-black text-sm tracking-wide shadow-[0_14px_36px_-12px_rgba(255,255,255,0.45)] hover:bg-[#FF1E42] hover:text-white active:scale-[0.98] transition-all duration-300"
                  >
                     <XIcon className="w-5 h-5 shrink-0" />
                     {lang === 'en' ? 'FOLLOW ON X' : 'تابع على X'}
                     <svg className={`w-4 h-4 shrink-0 ${isRTL ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                  </a>
               </div>
            </div>
         </div>
      </div>
   );
};

/* ============================ DISCORD — SCOVE HQ (discord.gg/scov) ============================ */
const DISCORD_GUILD_ID = '1559034318477721651';
const DISCORD_INVITE_CODE = 'scov';
const DISCORD_INVITE_URL = `https://discord.gg/${DISCORD_INVITE_CODE}`;
const DISCORD_BANNER = '/scove1-banner.png';
const DISCORD_MARK = '/scove1-logo.webp';

interface DiscordStats {
   members: number;
   online: number;
   name: string;
   channels: { name: string; type: number }[];
}

const compact = (n: number) =>
   n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K` : `${n}`;

export const DiscordWidget: React.FC<CommunityWidgetsProps> = ({ lang }) => {
   const [stats, setStats] = useState<DiscordStats | null>(null);
   const [failed, setFailed] = useState(false);
   const { ref, tilt, move, leave } = useTilt(9);
   const isRTL = lang === 'ar';

   useEffect(() => {
      let dead = false;
      const apply = (d: any) => {
         if (!d?.guild && typeof d?.approximate_member_count !== 'number') return false;
         setStats({
            members: Number(d.approximate_member_count) || 0,
            online: Number(d.approximate_presence_count) || 0,
            name: d?.guild?.name || 'SCOVE HQ',
            channels: Array.isArray(d?.channels) ? d.channels.slice(0, 3) : [],
         });
         return true;
      };
      const url = `https://discord.com/api/v10/invites/${DISCORD_INVITE_CODE}?with_counts=true`;
      const load = async () => {
         try {
            const controller = new AbortController();
            const t = setTimeout(() => controller.abort(), 8000);
            const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
            clearTimeout(t);
            if (r.ok && apply(await r.json())) { setFailed(false); return; }
         } catch {}
         try {
            const r = await fetch(`/api/kick?endpoint=${encodeURIComponent(url)}`);
            if (r.ok && apply(await r.json())) { setFailed(false); return; }
         } catch {}
         if (!dead) setFailed(true);
      };
      load();
      const interval = setInterval(load, 2 * 60 * 1000);
      return () => { dead = true; clearInterval(interval); };
   }, []);

   const live = [...(stats?.channels ?? [])].sort((a, b) => a.type - b.type);

   const features = [
      { ar: 'غرف صوتية', en: 'Voice rooms', d: 'M12 18.5a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM12 2a10 10 0 100 20 10 10 0 000-20z' },
      { ar: 'تنبيهات البث', en: 'Stream alerts', d: 'M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-4-5.7V5a2 2 0 10-4 0v.3A6 6 0 006 11v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 11-6 0' },
      { ar: 'فعاليات لفل ون', en: 'Level One events', d: 'M12 3l2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 16.5 6.8 19.3l1-5.9L3.5 9.2l5.9-.9L12 3z' },
      { ar: 'دعم مباشر', en: 'Direct support', d: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z' },
   ];

   return (
      <div className="perspective-1000 h-full">
         <div
            ref={ref}
            onPointerMove={move}
            onPointerLeave={leave}
            style={tiltStyle(tilt)}
            className="group relative h-full rounded-[26px] p-[1.5px] bg-gradient-to-b from-[#FF1E42]/70 via-[#FF6B81]/25 to-white/[0.06] shadow-[0_24px_70px_-20px_rgba(255,30,66,0.45)]"
         >
            <div className="relative h-full rounded-[24.5px] bg-[#08080c]/95 backdrop-blur-xl overflow-hidden flex flex-col">
               <div
                  className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-10"
                  style={{
                     opacity: tilt.on ? 1 : 0,
                     background: `radial-gradient(420px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,30,66,0.18), transparent 65%)`,
                  }}
               />

               {/* banner */}
               <div className="relative h-28 sm:h-36 overflow-hidden shrink-0 bg-black">
                  <img
                     src={DISCORD_BANNER}
                     alt="SCOVE Discord Banner"
                     aria-hidden="true"
                     className="absolute inset-0 w-full h-full object-cover scale-105 group-hover:scale-110 transition-transform duration-[2.5s] ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#08080c]/55 via-transparent to-[#08080c]" />
                  <span className="absolute top-3 start-3 inline-flex items-center gap-2 h-7 px-2.5 rounded-lg bg-black/60 backdrop-blur border border-white/15 text-white/85">
                     <span className="led bg-[#FF1E42] animate-pulse shadow-[0_0_8px_#FF1E42]" />
                     <span className="kicker" dir="ltr">DISCORD • GUILD</span>
                  </span>
                  <span className="absolute top-3 end-3 inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-[#FF1E42] text-white text-[10px] font-black tracking-[0.14em] shadow-[0_0_16px_rgba(255,30,66,0.6)]" dir="ltr">
                     <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                     {stats && stats.online > 0 ? `${compact(stats.online)} ONLINE` : 'LIVE HQ'}
                  </span>
               </div>

               {/* identity */}
               <div className="relative px-5 -mt-9 flex items-end gap-3">
                  <div className="relative shrink-0">
                     <div className="relative w-[68px] h-[68px] rounded-[20px] overflow-hidden border-2 border-[#FF1E42]/75 ring-4 ring-[#08080c] bg-[#08080c] shadow-[0_14px_32px_rgba(0,0,0,0.65)]">
                        <img src={DISCORD_MARK} alt="SCOVE emblem" className="w-full h-full object-cover" />
                     </div>
                     <span className="absolute -bottom-0.5 -end-0.5 w-7 h-7 rounded-full bg-[#5865F2] border-4 border-[#08080c] flex items-center justify-center">
                        <DiscordIcon className="w-3.5 h-3.5 text-white" />
                     </span>
                  </div>
                  <div className="min-w-0 flex-1 pb-1">
                     <h3 className="text-base sm:text-lg font-black text-white leading-tight truncate" dir="ltr">
                        {stats?.name || 'SCOVE HQ'}
                     </h3>
                     <p className="text-[11px] text-white/45 font-bold" dir="ltr">discord.gg/{DISCORD_INVITE_CODE}</p>
                  </div>
                  <div className="text-end shrink-0 pb-1">
                     <span className="jersey block text-3xl sm:text-4xl text-white leading-none" dir="ltr">
                        {stats && stats.members > 0 ? compact(stats.members) : '—'}
                     </span>
                     <span className="kicker block text-[#FF6B81] mt-1">{lang === 'en' ? 'members' : 'عضو'}</span>
                  </div>
               </div>

               {/* about + features */}
               <div className="px-5 mt-3">
                  <p className="text-[12px] leading-relaxed text-white/70 font-medium">
                     {lang === 'en'
                        ? 'The official SCOVE community — voice rooms, events, stream alerts and direct support.'
                        : 'مقر مجتمع سكوف الرسمي — غرف صوتية، فعاليات، تنبيهات البث المباشر ودعم سريع.'}
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                     {features.map((f) => (
                        <span key={f.en} className="inline-flex items-center gap-2 h-9 px-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[11px] font-bold text-white/70">
                           <svg className="w-3.5 h-3.5 text-[#FF6B81] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d={f.d} />
                           </svg>
                           <span className="truncate">{lang === 'en' ? f.en : f.ar}</span>
                        </span>
                     ))}
                  </div>
               </div>

               {/* stats */}
               <div className="px-5 mt-3.5 grid grid-cols-3 gap-2">
                  {[
                     { v: stats && stats.members > 0 ? compact(stats.members) : '—', l: lang === 'en' ? 'Members' : 'الأعضاء' },
                     { v: stats && stats.online > 0 ? compact(stats.online) : '—', l: lang === 'en' ? 'Online' : 'متصل الآن' },
                     { v: failed ? '—' : '24/7', l: lang === 'en' ? 'Open' : 'مفتوح' },
                  ].map((s, i) => (
                     <div key={i} className="rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2.5 text-center">
                        <span className="jersey block text-base sm:text-lg text-white leading-none" dir="ltr">{s.v}</span>
                        <span className="kicker block mt-1 text-white/40">{s.l}</span>
                     </div>
                  ))}
               </div>

               {/* live rooms */}
               <div className="px-5 mt-4 flex-1 flex flex-col">
                  <p className="inline-flex items-center gap-2 kicker text-white/40 mb-2">
                     <span className="w-1.5 h-1.5 rounded-full bg-[#FF1E42] animate-pulse shadow-[0_0_8px_#FF1E42]" />
                     {lang === 'en' ? 'LIVE ROOMS' : 'الغرف المباشرة'}
                  </p>
                  <div className="rounded-2xl border border-white/10 bg-black/40 p-3 flex-1 flex flex-col justify-center gap-2">
                     {live.length > 0 ? (
                        live.map((c) => (
                           <span key={c.name} className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-[#FF1E42]/15 border border-[#FF1E42]/35 flex items-center justify-center shrink-0">
                                 <svg className="w-3 h-3 text-[#FF6B81]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                              </span>
                              <span className="text-[12px] font-black text-white/80 truncate" dir="ltr">#{c.name}</span>
                              <span className="ms-auto text-[9px] font-black px-2 py-0.5 rounded-full bg-[#53FC18]/12 border border-[#53FC18]/35 text-[#53FC18]">LIVE</span>
                           </span>
                        ))
                     ) : (
                        <div className="flex items-center gap-2.5">
                           <span className="w-9 h-9 rounded-xl bg-[#FF1E42]/12 border border-[#FF1E42]/30 flex items-center justify-center shrink-0">
                              <svg className="w-4 h-4 text-[#FF6B81]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 18.5a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM12 2a10 10 0 100 20 10 10 0 000-20z" /></svg>
                           </span>
                           <span className="min-w-0">
                              <span className="block text-[12px] font-black text-white/85">
                                 {lang === 'en' ? 'Rooms are open 24/7' : 'الغرف مفتوحة على مدار الساعة'}
                              </span>
                              <span className="block text-[10px] text-white/40 font-bold mt-0.5">
                                 {lang === 'en' ? 'Join and pick your room' : 'انضم واختر غرفتك المفضلة'}
                              </span>
                           </span>
                        </div>
                     )}
                  </div>
               </div>

               {/* CTA */}
               <div className="px-5 pt-4 pb-5 mt-4">
                  <a
                     href={DISCORD_INVITE_URL}
                     target="_blank"
                     rel="noopener noreferrer"
                     aria-label={lang === 'en' ? 'Join the Discord server' : 'انضم لسيرفر الديسكورد'}
                     className="w-full min-h-[50px] rounded-2xl inline-flex items-center justify-center gap-2.5 bg-gradient-to-b from-[#FF4D6A] via-[#FF1E42] to-[#7A091B] text-white font-black text-sm tracking-wide shadow-[0_14px_36px_-12px_rgba(255,30,66,0.7)] hover:brightness-110 active:scale-[0.98] transition-all duration-300"
                  >
                     <DiscordIcon className="w-5 h-5 shrink-0" />
                     {lang === 'en' ? 'JOIN THE SERVER' : 'انضم للسيرفر'}
                     <svg className={`w-4 h-4 shrink-0 ${isRTL ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                  </a>
               </div>
            </div>
         </div>
      </div>
   );
};
