import React, { useEffect, useState } from 'react';
import { XIcon } from './Icons';
import { Language } from '../types';

interface ModsSectionProps {
   lang: Language;
}

interface ModProfile {
   handle: string;
   name: string;
   screenName: string;
   bio: string;
   followers: number;
   following: number;
   tweets: number;
   likes: number;
   avatar: string;
   banner: string;
   verified: boolean;
}

const CACHE_KEY = 'scove_mods_v1';
const MOD_ORDER = ['iishia5h3', 'j_llxd', 'iilfajr', 'abrror1'] as const;

const AVATAR_FALLBACK = '/scove1-logo.webp';

// Real snapshots from X (used until the live fetch responds).
const MODS_FALLBACK: Record<string, ModProfile> = {
   iishia5h3: {
      handle: 'iishia5h3',
      name: 'LVL1 | iShi5ah',
      screenName: 'iishia5h3',
      bio: 'Editor • Sheikha Alanzl • MT ~ POWR ~ LevelOne',
      followers: 1308,
      following: 542,
      tweets: 10453,
      likes: 19476,
      avatar: 'https://pbs.twimg.com/profile_images/2009067023632834560/r9WwOGCj_400x400.jpg',
      banner: 'https://pbs.twimg.com/profile_banners/1668733522251579393/1767834289/1500x500',
      verified: true,
   },
   j_llxd: {
      handle: 'j_llxd',
      name: 'جَيداء',
      screenName: 'j_llxd',
      bio: '✧˖°.',
      followers: 1496,
      following: 500,
      tweets: 8689,
      likes: 31077,
      avatar: 'https://pbs.twimg.com/profile_images/2103606703103062017/WTk9PvTH_400x400.jpg',
      banner: 'https://pbs.twimg.com/profile_banners/1889739676778643456/1795995111/1500x500',
      verified: false,
   },
   iilfajr: {
      handle: 'iilfajr',
      name: 'IlFAJRLEO',
      screenName: 'IIlFAJR',
      bio: 'Editor • Clips • MOD',
      followers: 1207,
      following: 421,
      tweets: 4980,
      likes: 10014,
      avatar: 'https://pbs.twimg.com/profile_images/2113998862188732416/v6akAi4w_400x400.jpg',
      banner: 'https://pbs.twimg.com/profile_banners/1482140740264370185/1788374929/1500x500',
      verified: false,
   },
   abrror1: {
      handle: 'abrror1',
      name: 'abrar',
      screenName: 'abrror1',
      bio: '',
      followers: 1560,
      following: 224,
      tweets: 6471,
      likes: 20009,
      avatar: 'https://pbs.twimg.com/profile_images/2102368080126980096/EGKFyGAm_400x400.jpg',
      banner: 'https://pbs.twimg.com/profile_banners/1966802782805004288/1794049746/1500x500',
      verified: false,
   },
};

const normAvatar = (raw?: string, handle = '') => {
   const v = String(raw || '').trim();
   if (!v) return `https://unavatar.io/x/${handle}`;
   return v.replace('_normal.', '_400x400.').replace(/_(normal|bigger|mini)(\.\w+)$/, '_400x400$2');
};

const normBanner = (raw?: string) => {
   const v = String(raw || '').trim();
   if (!v) return '';
   return /\/\d+x\d+$/.test(v) ? v : `${v}/1500x500`;
};

const normalize = (handle: string, u: any): ModProfile | null => {
   if (!u) return null;
   const fb = MODS_FALLBACK[handle];
   if (!fb) return null;
   const followers = Number(u.followers ?? u.followers_count) || 0;
   const account = String(u.screen_name || fb.screenName || handle);
   const bio = String(u.description || '').trim();
   return {
      handle,
      name: String(u.name || fb.name),
      screenName: account,
      bio: bio || fb.bio,
      followers: followers || fb.followers,
      following: Number(u.following ?? u.friends ?? u.friends_count) || fb.following,
      tweets: Number(u.tweets ?? u.statuses ?? u.statuses_count) || fb.tweets,
      likes: Number(u.likes) || fb.likes,
      avatar: normAvatar(u.avatar_url || u.avatar, account),
      banner: normBanner(u.banner_url || u.banner) || fb.banner,
      verified: Boolean(u.verification?.verified ?? u.verified ?? fb.verified),
   };
};

const readCache = (): Record<string, ModProfile> => {
   try {
      const raw = localStorage.getItem(CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== 'object') return { ...MODS_FALLBACK };
      const out: Record<string, ModProfile> = {};
      for (const h of MOD_ORDER) out[h] = { ...MODS_FALLBACK[h], ...(parsed[h] || {}) };
      return out;
   } catch {
      return { ...MODS_FALLBACK };
   }
};

const compact = (n: number) =>
   n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : `${n}`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const ModCard: React.FC<{ mod: ModProfile; index: number; lang: Language }> = ({ mod, index, lang }) => {
   const [bannerOk, setBannerOk] = useState(true);
   const [avatarOk, setAvatarOk] = useState(true);
   const isAr = lang === 'ar';
   const url = `https://x.com/${mod.screenName || mod.handle}`;

   return (
      <a
         href={url}
         target="_blank"
         rel="noopener noreferrer"
         dir={isAr ? 'rtl' : 'ltr'}
         title={`${mod.name} (@${mod.screenName})`}
         aria-label={`${mod.name} — @${mod.screenName}`}
         style={{ background: 'linear-gradient(135deg, rgba(255,77,106,.9), rgba(255,30,66,.35) 34%, rgba(255,255,255,.1) 56%, rgba(255,30,66,.7))' }}
         className="group relative block rounded-[22px] p-[1.5px] select-none transition-all duration-500 hover:-translate-y-1 active:scale-[0.99] hover:shadow-[0_22px_55px_-18px_rgba(255,30,66,0.75)]"
      >
         <div className="card-sheen relative h-[92px] sm:h-[100px] rounded-[20.5px] bg-[#08080c] overflow-hidden">
            {/* Real X banner */}
            {bannerOk ? (
               <img
                  src={mod.banner}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  onError={() => setBannerOk(false)}
                  className="absolute inset-0 w-full h-full object-cover opacity-60 scale-105 group-hover:scale-110 transition-all duration-[2s] ease-out"
               />
            ) : (
               <span
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{ background: 'radial-gradient(120% 160% at 12% 0%, rgba(255,30,66,.55), transparent 60%), linear-gradient(135deg, #22060d, #08080c 70%)' }}
               />
            )}
            {/* Design-colored overlays keep text readable and the crimson identity */}
            <span
               aria-hidden="true"
               className="absolute inset-0 pointer-events-none"
               style={{
                  background: isAr
                     ? 'linear-gradient(270deg, rgba(8,8,12,.95) 0%, rgba(8,8,12,.7) 46%, rgba(8,8,12,.22) 100%)'
                     : 'linear-gradient(90deg, rgba(8,8,12,.95) 0%, rgba(8,8,12,.7) 46%, rgba(8,8,12,.22) 100%)',
               }}
            />
            <span aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(255,30,66,.16), transparent 45%, rgba(0,0,0,.55))' }} />
            <span aria-hidden="true" className="absolute inset-y-0 start-0 w-[3px]" style={{ background: 'linear-gradient(180deg, #FFE4E8, #FF1E42 45%, #7A091B)', boxShadow: '0 0 16px rgba(255,30,66,.8)' }} />
            <span aria-hidden="true" className="absolute top-0 inset-x-6 h-px bg-gradient-to-l from-transparent via-[#FFE4E8]/70 to-transparent opacity-70" />

            <div className="relative h-full flex items-center gap-2.5 sm:gap-3.5 ps-3 sm:ps-4 pe-3 sm:pe-4">
               {/* Avatar */}
               <span className="relative shrink-0">
                  <span
                     className="block w-[54px] h-[54px] sm:w-[62px] sm:h-[62px] rounded-2xl p-[2px] shadow-[0_10px_26px_-8px_rgba(255,30,66,.7)] transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-2"
                     style={{ background: 'linear-gradient(140deg, #FFE4E8, #FF4D6A 38%, #FF1E42 68%, #7A091B)' }}
                  >
                     <span className="block w-full h-full rounded-[14px] overflow-hidden bg-black border border-black/60">
                        <img
                           src={avatarOk ? mod.avatar : AVATAR_FALLBACK}
                           alt={`${mod.name} avatar`}
                           loading="lazy"
                           onError={() => setAvatarOk(false)}
                           className="w-full h-full object-cover"
                        />
                     </span>
                  </span>
                  <span
                     dir="ltr"
                     className="absolute -bottom-1.5 -end-1.5 h-[19px] px-1.5 rounded-md bg-gradient-to-b from-[#FF4D6A] to-[#7A091B] border border-white/25 text-[8px] font-black text-white tracking-[0.12em] flex items-center justify-center shadow-[0_4px_12px_rgba(255,30,66,.65)]"
                  >
                     MOD
                  </span>
               </span>

               {/* One-line identity */}
               <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 min-w-0">
                     <span className="truncate text-[15px] sm:text-lg font-black text-white leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]" dir="auto">
                        {mod.name}
                     </span>
                     {mod.verified && (
                        <svg className="w-4 h-4 shrink-0 text-[#FF4D6A]" viewBox="0 0 24 24" fill="currentColor" aria-label="Verified">
                           <path d="M12 2l2.4 2.4 3.4-.5 1 3.3 3 1.6-1.4 3.2 1.4 3.2-3 1.6-1 3.3-3.4-.5L12 22l-2.4-2.4-3.4.5-1-3.3-3-1.6L3.6 12 2.2 8.8l3-1.6 1-3.3 3.4.5L12 2zm-1.1 12.4l4.5-4.5-1.4-1.4-3.1 3.1-1.5-1.5-1.4 1.4 2.9 2.9z" />
                        </svg>
                     )}
                  </span>
                  <span className="mt-1 flex items-center gap-1.5 min-w-0">
                     <span className="text-[10.5px] sm:text-[11px] font-bold text-[#FF8599] truncate" dir="ltr">@{mod.screenName}</span>
                     <span className="w-1 h-1 rounded-full bg-white/25 shrink-0" aria-hidden="true" />
                     <span className="text-[10px] sm:text-[10.5px] font-bold text-white/55 truncate">
                        <span dir="ltr">{compact(mod.followers)}</span> {isAr ? 'متابع' : 'followers'}
                     </span>
                  </span>
               </span>

               {/* Rank + X button */}
               <span className="shrink-0 flex items-center gap-1.5 sm:gap-2.5">
                  <span className="hidden sm:flex flex-col items-end leading-none">
                     <span className="font-gaming text-[22px] leading-none text-[#FF4D6A] group-hover:text-white transition-colors" dir="ltr">0{index + 1}</span>
                     <span className="text-[8px] font-black tracking-[0.2em] text-white/35 uppercase mt-0.5" dir="ltr">TEAM</span>
                  </span>
                  <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-white/85 bg-black/60 border border-[#FF1E42]/45 backdrop-blur transition-all duration-300 group-hover:bg-[#FF1E42] group-hover:border-[#FF1E42] group-hover:text-white group-hover:shadow-[0_0_22px_rgba(255,30,66,.7)]">
                     <XIcon className="w-4 h-4" />
                  </span>
               </span>
            </div>

            <span aria-hidden="true" className="absolute bottom-0 start-0 h-[2px] w-0 group-hover:w-full transition-all duration-500" style={{ background: 'linear-gradient(90deg, #FFE4E8, #FF1E42)', boxShadow: '0 0 12px #FF1E42' }} />
         </div>
      </a>
   );
};

export const ModsSection: React.FC<ModsSectionProps> = ({ lang }) => {
   const [mods, setMods] = useState<Record<string, ModProfile>>(() => readCache());

   useEffect(() => {
      let dead = false;

      const apply = (handle: string, raw: any) => {
         const next = normalize(handle, raw);
         if (!next) return false;
         if (dead) return true;
         setMods((prev) => {
            const merged = { ...prev, [handle]: { ...prev[handle], ...next } };
            try { localStorage.setItem(CACHE_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
            return merged;
         });
         return true;
      };

      const loadOne = async (handle: string) => {
         // 1) same-origin Edge proxy (retries + fxtwitter v2/v1 + syndication fallback)
         for (let i = 0; i < 2; i++) {
            try {
               const res = await fetch(`/api/x?handle=${handle}`);
               if (res.ok) {
                  const j = await res.json();
                  if (apply(handle, j?.profile)) return;
               }
            } catch { /* try direct */ }
         }
         // 2) direct fxtwitter v2 (flaky instances: retry a few times)
         for (let i = 0; i < 3; i++) {
            try {
               const res = await fetch(`https://api.fxtwitter.com/2/profile/${handle}`);
               if (res.ok) {
                  const j = await res.json();
                  if (apply(handle, j?.user)) return;
               }
            } catch { /* keep cached/fallback */ }
            await sleep(450);
         }
      };

      const loadAll = () => { MOD_ORDER.forEach((h) => { void loadOne(h); }); };
      loadAll();
      const interval = setInterval(loadAll, 3 * 60 * 1000);
      return () => { dead = true; clearInterval(interval); };
   }, []);

   return (
      <div className="relative">
         <div aria-hidden="true" className="absolute -top-10 end-0 w-64 h-64 rounded-full bg-[#FF1E42]/15 blur-[90px] pointer-events-none" />
         <div aria-hidden="true" className="absolute -bottom-12 start-0 w-72 h-72 rounded-full bg-[#7A091B]/20 blur-[100px] pointer-events-none" />
         <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3.5">
            {MOD_ORDER.map((handle, i) => (
               <ModCard key={handle} mod={mods[handle] || MODS_FALLBACK[handle]} index={i} lang={lang} />
            ))}
         </div>
      </div>
   );
};

export default ModsSection;
