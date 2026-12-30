import React, { useState, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { KickIcon, XIcon, WhatsAppIcon, DiscordIcon, TwitchIcon } from './components/Icons';
import { SocialLink, Language } from './types';
import { StreamPlayer } from './components/StreamPlayer';
import { SiteHeader } from './components/SiteHeader';

// Heavy below-fold chunks — split out of the first paint
const HonorSection = lazy(() => import('./components/StatsSection').then(m => ({ default: m.HonorSection })));
const ArchiveSection = lazy(() => import('./components/StatsSection').then(m => ({ default: m.ArchiveSection })));
const ChatWidget = lazy(() => import('./components/Chat').then(m => ({ default: m.ChatWidget })));
const XWidget = lazy(() => import('./components/CommunityWidgets').then(m => ({ default: m.XWidget })));
const DiscordWidget = lazy(() => import('./components/CommunityWidgets').then(m => ({ default: m.DiscordWidget })));
const ModsSection = lazy(() => import('./components/ModsSection').then(m => ({ default: m.ModsSection })));

// --- Constants (SCOVE) ---
const DEFAULT_PROFILE_IMAGE = "/scove1-logo.webp";
import { kickFetch } from './utils/kickApi';
import { getAllSocialMediaStats, formatFollowerCount, readSocialCache, SOCIAL_TTL_MS } from './utils/socialMediaApi';

const PC_BACKGROUND = "/bg-scove.png";
const BANNER_IMAGE = "/scove1-banner.png";
const DOKAN_LOGO = "/dokan-scove.png";
const CHANNEL_SLUG = 'scove1';
const DISCORD_INVITE = 'scov';
const WHATSAPP_URL = 'https://www.whatsapp.com/channel/0029VbEYy2F1SWsu56zjJq1U';
const X_URL = 'https://x.com/SCOVE_';
const DOKAN_URL = 'https://tip.dokan.sa/scove1';

const createSocialLink = (key: string, value: string, followerCount?: string, specialDetail?: string): SocialLink | null => {
    if (!value) return null;
    const handle = value.replace(/^https?:\/\/(www\.)?(twitter|x|instagram|youtube|tiktok|facebook|snapchat|whatsapp|discord)\.(com|gg)\//i, '')
        .replace(/^(channel|invite)\//i, '')
        .replace(/^@/, '')
        .replace(/\/$/, '');
    switch (key) {
        case 'twitter': return { name: 'X', url: value.startsWith('http') ? value : `https://x.com/${handle}`, icon: <XIcon className="w-7 h-7" />, color: '', username: `@${handle}`, hex: '#FFFFFF', followerCount, specialDetail };
        case 'whatsapp': return { name: 'WhatsApp', url: value, icon: <WhatsAppIcon className="w-7 h-7" />, color: '', username: 'قناة سكوف', hex: '#25D366', followerCount, specialDetail };
        case 'discord': return { name: 'Discord', url: value, icon: <DiscordIcon className="w-7 h-7" />, color: '', username: 'SCOVE HQ', hex: '#5865F2', followerCount, specialDetail };
        default: return null;
    }
};

const KICK_SOCIAL: SocialLink = {
    name: 'KICK',
    url: `https://kick.com/${CHANNEL_SLUG}`,
    icon: <KickIcon className="w-8 h-8" />,
    color: '',
    username: CHANNEL_SLUG,
    hex: '#53FC18',
    followerCount: '—',
    specialDetail: 'المسرح الرئيسي والبث المباشر'
};

const TWITCH_URL = 'https://www.twitch.tv/SCOVE1';

const TWITCH_SOCIAL: SocialLink = {
    name: 'Twitch',
    url: TWITCH_URL,
    icon: <TwitchIcon className="w-8 h-8" />,
    color: '',
    username: 'SCOVE1',
    hex: '#9146FF',
    followerCount: '—',
    specialDetail: 'قناة تويتش • البث المباشر'
};

const buildDefaultSocials = (stats: Record<string, string>): SocialLink[] => ([
    { ...KICK_SOCIAL, followerCount: stats['KICK'] || KICK_SOCIAL.followerCount },
    { ...TWITCH_SOCIAL, followerCount: stats['Twitch'] || TWITCH_SOCIAL.followerCount },
    createSocialLink('whatsapp', WHATSAPP_URL, stats['WhatsApp'] || '—', 'قناة الواتساب • كل جديد'),
    createSocialLink('discord', `https://discord.gg/${DISCORD_INVITE}`, stats['Discord'], 'مقر المجتمع • لفل ون'),
    createSocialLink('twitter', X_URL, stats['X'], 'الأخبار والتحديثات أول بأول'),
].filter(Boolean) as SocialLink[]);

const TRANSLATIONS = {
    en: {
        status: 'LIVE NOW', statusOffline: 'OFFLINE',
        headerTitle: 'SCOVE Official Hub',
        eyebrow: 'Saudi Streamer • Level One Management',
        nameAr: 'SCOVE',
        bio: 'SCOVE (Abdulrahman) — Saudi streamer on Kick & Level One Management. Daily streams, high-energy challenges, gaming, and unforgettable nights. Your official hub for every platform, live stats, and clips.',
        tags: ['Level One', 'Just Chatting', 'Gaming', 'Saudi'],
        defaultStreamTitle: 'CHECK OUT THE VODS | FOLLOW NOW',
        defaultCategory: 'Offline',
        footer: '© 2026 SCOVE عبدالرحمن. All Rights Reserved.',
        poweredBy: 'POWERED BY SCOVE ERA • LEVEL ONE',
        watchLive: 'Watch Live', followX: 'Follow on X',
        subOnly: 'SUB ONLY', dropsEnabled: 'DROPS ENABLED', noTags: 'No tags',
        shareTitle: 'SCOVE عبدالرحمن — Stream Hub', shareText: 'Watch SCOVE (Abdulrahman) live on Kick ⚡', copied: 'Link copied!',
        lastSessionReport: 'Last session report', ago: 'Ago', duration: 'Duration',
        categoriesSpent: 'Categories in this stream', highlights: 'Stream highlights',
        socialsTitle: 'Social Arena', socialsSub: 'One hub — every platform. Pick your battlefield.',
        communityTitle: 'Community HQ', communitySub: 'The server and the feed — where the SCOVE community lives.',
        modsTitle: 'Mod Squad', modsSub: 'The SCOVE moderation team — the crown guard of the channel.',
        supportTitle: 'Support the Channel', supportSub: 'Your support keeps the crimson fire burning.',
        honorTitle: 'Hall of Fame', honorSub: 'Top supporters & chat legends across every stream.',
        archiveTitle: 'Archive', archiveSub: 'Clips and past streams — direct to Kick.',
        statsTitle: 'Stream Stats', statsSub: 'Live numbers from the SCOVE arena.',
        tiersTitle: 'Special alert tiers',
        theaterTitle: 'Live Theater', viewers: 'watching',
        statsKick: 'Kick followers', statsPlatforms: 'Platforms', statsWhatsApp: 'WhatsApp', statsRole: 'Affiliation',
        follow: 'Follow', open: 'Open', followers: 'followers',
    },
    ar: {
        status: 'بث مباشر الآن', statusOffline: 'غير متصل حالياً',
        headerTitle: 'مركز سكوف الرسمي',
        eyebrow: 'ستريمر سعودي • إدارة لفل ون',
        nameAr: 'SCOVE',
        bio: 'SCOVE (عبدالرحمن) – ستريمر سعودي على كيك ومن إدارة لفل ون. بثوث يومية، تحديات حماسية، قيمنق وسهرات ما تنسى. هذا مركزك الرسمي: كل المنصات، كل الأرقام وكل اللقطات في مكان واحد.',
        tags: ['لفل ون', 'Just Chatting', 'قيمنق', 'تحديات'],
        defaultStreamTitle: 'تابع البثوث السابقة | تابعني الآن',
        defaultCategory: 'غير متصل',
        footer: '© 2026 SCOVE عبدالرحمن. جميع الحقوق محفوظة.',
        poweredBy: 'بدعم من SCOVE ERA • LEVEL ONE',
        watchLive: 'شاهد البث', followX: 'تابع على X',
        subOnly: 'للمشتركين فقط', dropsEnabled: 'الجوائز مفعلة', noTags: 'لا يوجد وسوم',
        shareTitle: 'SCOVE عبدالرحمن — مركز سكوف', shareText: 'شوف بث SCOVE عبدالرحمن المباشر على كيك ⚡', copied: 'تم نسخ الرابط!',
        lastSessionReport: 'تقرير الجلسة الأخيرة', ago: 'منذ', duration: 'المدة',
        categoriesSpent: 'الفئات التي تم بثها', highlights: 'لقطات ممتعة من البث',
        socialsTitle: 'ساحة التواصل', socialsSub: 'كل المنصات في مكان واحد — اختر ساحتك.',
        communityTitle: 'مقر المجتمع', communitySub: 'السيرفر والفيد — المكان اللي مجتمع سكوف يعيش فيه فعلياً.',
        modsTitle: 'فريق المودات', modsSub: 'طاقم الإشراف في مجتمع سكوف — نخبة تاج القناة.',
        supportTitle: 'دعم القناة', supportSub: 'دعمك يخلي الحماس يشتعل ويستمر.',
        honorTitle: 'لوحة الشرف', honorSub: 'كبار الداعمين وأساطير الشات عبر كل البثوث.',
        archiveTitle: 'الأرشيف', archiveSub: 'اللقطات والبثوث السابقة — تنقلك إلى كيك مباشرة.',
        statsTitle: 'إحصائيات البث', statsSub: 'أرقام ساحة سكوف لحظة بلحظة.',
        tiersTitle: 'مستويات التنبيه الخاصة',
        theaterTitle: 'مسرح البث المباشر', viewers: 'مشاهد',
        statsKick: 'متابع كيك', statsPlatforms: 'منصة رسمية', statsWhatsApp: 'قناة الواتساب', statsRole: 'الإدارة',
        follow: 'تابع', open: 'افتح', followers: 'متابع',
    }
};

// ================= DESIGN SYSTEM =================

const Reveal: React.FC<{ children: React.ReactNode; delay?: number; className?: string }> = ({ children, delay = 0, className = '' }) => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (typeof IntersectionObserver === 'undefined') { el.classList.add('is-visible'); return; }
        const obs = new IntersectionObserver((entries) => {
            entries.forEach((e) => { if (e.isIntersecting) { el.classList.add('is-visible'); obs.disconnect(); } });
        }, { threshold: 0, rootMargin: '0px 0px -60px 0px' });
        obs.observe(el);
        return () => obs.disconnect();
    }, []);
    return <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
};

const ArenaBackground: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx) return;
        let raf = 0; let w = 0; let h = 0;
        const isMobile = window.matchMedia('(max-width: 768px)').matches;
        const DPR = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5);
        type P = { x: number; y: number; r: number; vy: number; vx: number; sway: number; phase: number; a: number; ember: boolean; spark: boolean };
        let parts: P[] = [];
        const resize = () => {
            w = window.innerWidth; h = window.innerHeight;
            canvas.width = Math.floor(w * DPR); canvas.height = Math.floor(h * DPR);
            canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
            ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            const n = Math.min(isMobile ? 9 : 22, Math.floor(w / 70));
            parts = Array.from({ length: n }, () => ({
                x: Math.random() * w, y: Math.random() * h,
                r: 0.7 + Math.random() * 1.9,
                vy: -(0.25 + Math.random() * 0.7), vx: (Math.random() - 0.5) * 0.2,
                sway: 0.3 + Math.random() * 0.9, phase: Math.random() * Math.PI * 2,
                a: 0.14 + Math.random() * 0.34, ember: Math.random() > 0.4, spark: Math.random() > 0.45,
            }));
        };
        resize();
        window.addEventListener('resize', resize);
        let t = 0; let last = 0;
        const tick = (now: number) => {
            raf = requestAnimationFrame(tick);
            if (document.hidden) return;
            if (now - last < (isMobile ? 42 : 34)) return;
            last = now;
            t += 0.034;
            ctx.clearRect(0, 0, w, h);
            for (const p of parts) {
                p.y += p.vy * 2;
                p.x += p.vx * 2 + Math.sin(t * p.sway + p.phase) * 0.5;
                if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
                if (p.x < -12) p.x = w + 12; if (p.x > w + 12) p.x = -12;
                const flick = p.ember ? (0.72 + 0.28 * Math.sin(t * 5 + p.phase)) : 1;
                const alpha = Math.max(0, Math.min(1, p.a * flick));
                const col = p.spark ? '255,30,66' : p.ember ? '255,107,129' : '255,228,232';
                const dim = p.spark || p.ember ? 1 : 0.45;
                ctx.globalAlpha = alpha * 0.22 * dim;
                ctx.fillStyle = `rgb(${col})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = alpha * dim;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        };
        raf = requestAnimationFrame(tick);
        return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
    }, []);
    return (
        <div className="fixed inset-0 z-0 bg-[#050508] overflow-hidden" aria-hidden="true">
            <div className="plate" />
            <div className="plate plate_foot" />
            <div className="aurora-orb absolute -top-24 -left-24 w-[40vw] h-[40vw] max-w-[520px] max-h-[520px] rounded-full bg-[#FF1E42]/[0.11] blur-[130px] animate-aurora" />
            <div className="aurora-orb absolute top-[6%] right-[-6%] w-[30vw] h-[30vw] max-w-[400px] max-h-[400px] rounded-full bg-[#FF6B81]/[0.09] blur-[120px] animate-aurora" style={{ animationDelay: '-8s' }} />
            <canvas ref={canvasRef} className="absolute inset-0 opacity-55" />
        </div>
    );
};

const SectionHeading: React.FC<{ no: string; title: string; sub?: string; en?: string; compact?: boolean }> = ({ no, title, sub, en, compact }) => (
    <div className={`flex items-end gap-3 md:gap-5 ${compact ? 'mb-5 md:mb-7' : 'mb-6 md:mb-9'}`}>
        <span className="relative font-gaming text-4xl sm:text-5xl md:text-7xl leading-none text-stroke-ice select-none shrink-0"
            style={{ filter: 'drop-shadow(0 0 22px rgba(255,30,66,.4))' }}
            dir="ltr"
            aria-hidden="true">{no}</span>
        <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-3 flex-wrap">
                <h2 className="text-[26px] sm:text-3xl md:text-[42px] font-black leading-tight tracking-tight text-white">{title}</h2>
                {en && en.toUpperCase() !== title.toUpperCase().trim() && (
                    <span className="hidden sm:inline-flex items-center text-[10px] font-black tracking-[0.32em] uppercase text-[#FF6B81]/75"
                        style={{ transform: 'translateY(-2px)' }} dir="ltr">{en}</span>
                )}
            </div>
            {sub && <p className="text-[13px] md:text-[15px] text-white/60 mt-2 font-medium leading-relaxed">{sub}</p>}
            <div className="relative mt-3.5 md:mt-4 h-[2px] w-full rounded-full bg-gradient-to-l from-[#FF1E42]/60 via-[#FF6B81]/28 to-transparent">
                <span className="absolute inset-y-0 start-0 w-14 rounded-full"
                    style={{ background: 'linear-gradient(90deg,#FFE4E8,#FF1E42)', boxShadow: '0 0 14px rgba(255,30,66,.75)' }} aria-hidden="true" />
            </div>
        </div>
    </div>
);

const Marquee: React.FC<{ lang: Language }> = ({ lang }) => {
    const items = lang === 'ar'
        ? ['SCOVE عبدالرحمن', 'إدارة لفل ون', 'بثوث أسطورية', 'تفاعل لا يتوقف', 'تحديات سكوف', 'سهرات كيك', 'LEVEL ONE']
        : ['SCOVE ABDULRAHMAN', 'LEVEL ONE MANAGEMENT', 'EPIC STREAMS', 'NONSTOP HYPE', 'SAUDI STREAMER', 'SCOVE ERA', 'KICK LIVE'];
    const row = [...items, ...items];
    return (
        <div className="relative -mx-3 sm:-mx-4 md:-mx-8 overflow-hidden border-y border-[#FF1E42]/25 bg-black/65 backdrop-blur-md marquee-mask" dir="ltr" aria-hidden="true">
            <div className="flex w-max animate-marquee gap-0 py-2.5 md:py-3">
                {row.map((t, i) => (
                    <span key={i} className="flex items-center gap-6 px-6 whitespace-nowrap text-[12px] md:text-sm font-black tracking-[0.25em] text-white/65">
                        <span className={i % 2 ? 'text-white/65' : 'text-[#FF4D6A]'}>{t}</span>
                        <span className="w-1.5 h-1.5 rotate-45 bg-[#FF1E42]/80 inline-block" />
                    </span>
                ))}
            </div>
        </div>
    );
};

const CountUp: React.FC<{ value: number; duration?: number }> = ({ value, duration = 1300 }) => {
    const [n, setN] = useState(0);
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(value); return; }
        let raf = 0;
        const t0 = performance.now();
        const step = (t: number) => {
            const p = Math.min(1, (t - t0) / duration);
            setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
            if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [value, duration]);
    return <span dir="ltr">{n.toLocaleString('en-US')}</span>;
};

// --- Last Session Report (links directly to Kick VODs & Clips) ---
const LastSessionReport: React.FC<{ lang: Language; data: any; clips: any[]; past?: any[] }> = ({ lang, data, clips, past = [] }) => {
    if (!data) return null;
    const timeAgo = (date: string) => {
        if (!date) return '---';
        const now = new Date(); const pastD = new Date(date);
        if (isNaN(pastD.getTime())) return '---';
        const diff = Math.floor((now.getTime() - pastD.getTime()) / 1000);
        if (diff < 60) return lang === 'en' ? `${diff}s ago` : `منذ ${diff} ثانية`;
        if (diff < 3600) return lang === 'en' ? `${Math.floor(diff / 60)}m ago` : `منذ ${Math.floor(diff / 60)} دقيقة`;
        if (diff < 86400) return lang === 'en' ? `${Math.floor(diff / 3600)}h ago` : `منذ ${Math.floor(diff / 3600)} ساعة`;
        return lang === 'en' ? `${Math.floor(diff / 86400)}d ago` : `منذ ${Math.floor(diff / 86400)} يوم`;
    };
    const formatDuration = (val: number) => {
        if (!val) return '0h 0m';
        const totalSeconds = val > 1000000 ? Math.floor(val / 1000) : val;
        return `${Math.floor(totalSeconds / 3600)}h ${Math.floor((totalSeconds % 3600) / 60)}m`;
    };
    const t = TRANSLATIONS[lang] as any;
    const thumbnail = data?.thumbnail?.url || data?.thumbnail?.src || (typeof data?.thumbnail === 'string' ? data.thumbnail : '') || data?.responsive_url || BANNER_IMAGE;
    const views = Number(data?.views ?? data?.video?.views ?? 0);
    const peak = Number(data?.viewer_count ?? 0);
    const durH = data?.duration > 1000000 ? data.duration / 3600000 : (Number(data?.duration) || 0) / 3600;
    const vph = durH > 0.05 ? Math.round(views / durH) : views;
    const vodUuidOf = (v: any) => v?.uuid || v?.video?.uuid || v?.id;
    const vodUrl = data ? `https://kick.com/${CHANNEL_SLUG}/videos/${vodUuidOf(data)}` : `https://kick.com/${CHANNEL_SLUG}/videos`;
    const isSubOnly = data?.video?.status === 'subscriber_only' || data?.video?.is_private === true;
    const fullDate = (() => { try { return new Date(data.created_at).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } })();
    const sessions = [data, ...past].filter(Boolean).slice(0, 4);
    const maxV = Math.max(1, ...sessions.map((s: any) => Number(s.views ?? s.video?.views ?? 0)));
    const compact = (v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : `${v}`;
    const vodUrlOf = (v: any) => `https://kick.com/${CHANNEL_SLUG}/videos/${vodUuidOf(v)}`;
    const allSessions = [data, ...past].filter(Boolean);
    const allCats: any[] = [];
    allSessions.forEach((s: any) => {
        const raw = s?.categories;
        const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
        arr.forEach((c: any) => {
            const inner = c?.category || c;
            if (inner && !allCats.some(x => (x.id ?? x.slug ?? x.name) === (inner.id ?? inner.slug ?? inner.name))) allCats.push(inner);
        });
    });
    const catTags: string[] = [...new Set(allCats.flatMap((c: any) => c.tags || []))].slice(0, 6) as string[];
    const L = {
        views: lang === 'en' ? 'VIEWS' : 'المشاهدات',
        peak: lang === 'en' ? 'PEAK' : 'الذروة',
        perHour: lang === 'en' ? 'VIEWS / HR' : 'مشاهدة / ساعة',
        pulse: lang === 'en' ? 'RECENT SESSIONS PULSE' : 'نبض الجلسات الأخيرة',
        watch: lang === 'en' ? 'WATCH ON KICK' : 'شاهد على كيك',
        family: lang === 'en' ? 'FAMILY' : 'عائلي',
    };
    const stats = [
        { label: t.duration, value: <span dir="ltr">{formatDuration(data?.duration || 0)}</span>, hot: true, icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
        { label: L.views, value: <CountUp value={views} />, hot: false, icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg> },
        { label: L.peak, value: <CountUp value={peak} />, hot: true, icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 1015 12a3 3 0 00-2.88 3.12z" clipRule="evenodd" /></svg> },
        { label: L.perHour, value: <CountUp value={vph} />, hot: false, icon: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg> },
    ];
    return (
        <Reveal className="w-full">
            <div className="relative overflow-hidden rounded-[28px] md:rounded-[36px] border border-[#FF1E42]/20 bg-[#0a0a0f]/88 backdrop-blur-xl shadow-[0_30px_80px_rgba(0,0,0,0.65)]">
                <img src={thumbnail} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover blur-3xl opacity-25 scale-110 pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-black/85 pointer-events-none" />
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-l from-transparent via-[#FF1E42] to-transparent" />
                <div className="relative p-5 sm:p-8 md:p-10">
                    <div className="flex flex-wrap items-center gap-3 mb-6 md:mb-8 animate-fade-in-up">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FF1E42] shadow-[0_0_14px_#FF1E42] animate-pulse shrink-0" />
                        <span className="text-[11px] font-black tracking-[0.35em] text-white/50 uppercase">{t.lastSessionReport}</span>
                        <span className="ms-auto flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-black px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-white/75">
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                {fullDate} • {timeAgo(data?.created_at)}
                            </span>
                            <span className={`text-[10px] font-black px-3 py-1.5 rounded-full border tracking-widest ${isSubOnly ? 'bg-[#FF1E42]/15 border-[#FF1E42]/45 text-[#FFE4E8]' : 'bg-[#FF1E42]/15 border-[#FF1E42]/45 text-[#FF6B81]'}`}>
                                {isSubOnly ? t.subOnly : 'PUBLIC'}
                            </span>
                        </span>
                    </div>

                    <div className="flex flex-col lg:flex-row gap-6 md:gap-8 items-start">
                        <div className="[perspective:1200px] w-full lg:w-[380px] shrink-0 animate-fade-in-up" style={{ animationDelay: '80ms' }}>
                            <a href={vodUrl} target="_blank" rel="noopener noreferrer"
                                className="group relative block aspect-video rounded-2xl overflow-hidden border border-[#FF1E42]/35 bg-black shadow-[0_24px_60px_-16px_rgba(255,30,66,0.4)] [transform:rotateY(-7deg)_rotateX(2deg)] hover:[transform:rotateY(0deg)_rotateX(0deg)] transition-transform duration-700 cursor-pointer">
                                <img src={thumbnail} alt="Last Session" loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                                <span className="absolute top-3 start-3 text-[10px] font-black px-2.5 py-1 rounded-full bg-black/75 border border-[#FF1E42]/40 text-[#FFE4E8] backdrop-blur">KICK VOD</span>
                                <span className="absolute inset-0 m-auto w-14 h-14 md:w-16 md:h-16 rounded-full bg-[#FF1E42]/30 backdrop-blur-md border border-[#FF1E42]/80 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-[0_0_36px_rgba(255,30,66,0.65)]">
                                    <svg className="w-6 h-6 text-white fill-current translate-x-[1px] rtl:-translate-x-[1px]" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                </span>
                                <span className="absolute bottom-3 end-3 text-[10px] font-black px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-white" dir="ltr">{formatDuration(data?.duration || 0)}</span>
                                <span className="absolute bottom-3 start-3 inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-white" dir="ltr">
                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                    {compact(views)}
                                </span>
                            </a>
                            <a href={vodUrl} target="_blank" rel="noopener noreferrer"
                                className="mt-3 w-full min-h-[48px] flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FF4D6A] via-[#FF1E42] to-[#7A091B] text-white font-black text-sm shadow-[0_12px_30px_-10px_rgba(255,30,66,0.65)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer">
                                {L.watch}
                                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                            </a>
                        </div>

                        <div className="flex-1 min-w-0 w-full">
                            <div className="flex flex-wrap items-center gap-2 mb-3 animate-fade-in-up" style={{ animationDelay: '140ms' }}>
                                <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-white/[0.07] border border-white/10 text-white/75" dir="ltr">{data?.language || 'AR'}</span>
                                <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-white/[0.07] border border-white/10 text-white/75">{data?.is_mature ? '18+' : L.family}</span>
                                {catTags.map((tag, i) => <span key={i} className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#FF1E42]/12 border border-[#FF1E42]/35 text-[#FF8599]" dir="ltr">#{tag}</span>)}
                            </div>
                            <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-white leading-snug mb-5 animate-fade-in-up" style={{ animationDelay: '180ms' }}>{data?.session_title || data?.title || t.defaultStreamTitle}</h3>
                            <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">
                                {stats.map((s, i) => (
                                    <div key={i} className={`card-sheen relative overflow-hidden rounded-2xl border px-4 py-4 text-center backdrop-blur-md animate-fade-in-up ${s.hot ? 'bg-[#FF1E42]/[0.09] border-[#FF1E42]/30' : 'bg-white/[0.04] border-white/10'}`} style={{ animationDelay: `${220 + i * 80}ms` }}>
                                        <span className={`mx-auto w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${s.hot ? 'bg-[#FF1E42]/20 text-[#FF6B81]' : 'bg-white/[0.07] text-white/60'}`}>{s.icon}</span>
                                        <p className="text-lg sm:text-xl md:text-2xl font-black text-white">{s.value}</p>
                                        <p className="text-[9px] sm:text-[10px] font-bold text-white/40 uppercase tracking-widest mt-1">{s.label}</p>
                                    </div>
                                ))}
                            </div>

                            {sessions.length > 1 && (
                                <div className="mt-6 animate-fade-in-up" style={{ animationDelay: '540ms' }}>
                                    <p className="text-[10px] font-black tracking-[0.25em] text-white/35 uppercase mb-3">{L.pulse}</p>
                                    <div className="flex items-end gap-2 sm:gap-3 h-28 sm:h-32" dir="ltr">
                                        {sessions.map((s: any, i: number) => {
                                            const v = Number(s.views ?? s.video?.views ?? 0);
                                            const h = Math.max(10, Math.round((v / maxV) * 100));
                                            const cur = i === 0;
                                            return (
                                                <a key={s.id || i} href={vodUrlOf(s)} target="_blank" rel="noopener noreferrer" title={s.session_title || s.title}
                                                    className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group/bar min-w-0">
                                                    <span className={`text-[10px] sm:text-[11px] font-black ${cur ? 'text-[#FF6B81]' : 'text-white/45'}`} dir="ltr">{compact(v)}</span>
                                                    <span className="tier-bar w-full max-w-[90px] rounded-t-lg border-x border-t relative overflow-hidden"
                                                        style={{
                                                            height: `${h}%`, animationDelay: `${i * 120}ms`,
                                                            background: cur ? 'linear-gradient(to bottom, #FF1E42, #FF1E4255 60%, rgba(0,0,0,0.5))' : 'linear-gradient(to bottom, rgba(255,255,255,0.35), rgba(255,255,255,0.06))',
                                                            borderColor: cur ? '#FF1E4288' : 'rgba(255,255,255,0.15)',
                                                            boxShadow: cur ? '0 0 22px -4px rgba(255,30,66,0.75)' : 'none',
                                                        }}>
                                                        <span className="absolute top-0 inset-x-2 h-1 rounded-full bg-white/40 blur-[1px]" />
                                                    </span>
                                                    <span className={`w-full max-w-[90px] h-1.5 rounded-b bg-black/70 border-x border-b ${cur ? 'border-[#FF1E42]/50' : 'border-white/10'}`} />
                                                </a>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {allCats.length > 0 && (
                                <div className="mt-6 animate-fade-in-up" style={{ animationDelay: '620ms' }}>
                                    <p className="kicker text-white/35 mb-3" dir="ltr">// {t.categoriesSpent}</p>
                                    <div className="flex flex-wrap gap-2">
                                        {allCats.map((cat: any, i: number) => {
                                            const catName = cat.name || cat.category?.name || 'Just Chatting';
                                            const slug = cat.slug || cat.category?.slug || catName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
                                            const catImg = cat.banner?.url || cat.banner?.responsive || cat.category?.banner?.url || cat.category?.banner?.responsive || cat.responsive_url || cat.thumbnail?.url || cat.category?.responsive_url || cat.category?.thumbnail?.url || `https://files.kick.com/categories/${slug}/fullsize.png`;
                                            return (
                                                <span key={i} className="inline-flex items-center gap-2 bg-white/[0.05] border border-white/10 rounded-full ps-1 pe-3 py-1 hover:border-[#FF1E42]/45 transition-colors">
                                                    <span className="w-7 h-7 rounded-full overflow-hidden bg-black border border-white/10 block">
                                                        <img src={catImg} alt={catName} loading="lazy" className="w-full h-full object-cover"
                                                            onError={(e) => { const tg = e.target as HTMLImageElement; tg.src = DEFAULT_PROFILE_IMAGE; }} />
                                                    </span>
                                                    <span className="text-[11px] font-bold text-white/80">{catName}</span>
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {clips && clips.length > 0 && (
                        <div className="mt-8 md:mt-10 pt-7 border-t border-white/[0.07] animate-fade-in-up" style={{ animationDelay: '680ms' }}>
                            <div className="flex items-center gap-2.5 mb-5">
                                <span className="w-2 h-2 rounded-full bg-[#FF1E42] shadow-[0_0_10px_#FF1E42]" />
                                <span className="text-[11px] font-black tracking-[0.25em] text-white/45 uppercase">{t.highlights}</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 md:gap-4">
                                {clips.slice(0, 3).map((clip: any, i: number) => (
                                    <a key={clip.id || i} href={`https://kick.com/${CHANNEL_SLUG}/clips/${clip.id}`} target="_blank" rel="noopener noreferrer"
                                        className="group relative aspect-video rounded-xl md:rounded-2xl overflow-hidden border border-white/10 bg-black hover:border-[#FF1E42]/65 hover:-translate-y-1 transition-all duration-300">
                                        <img src={clip.thumbnail_url || clip.thumbnail?.url || BANNER_IMAGE} alt={clip.title} loading="lazy"
                                            className="w-full h-full object-cover opacity-75 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
                                        <span className="absolute top-1.5 start-1.5 w-5 h-5 md:w-6 md:h-6 rounded-lg bg-black/70 border border-white/15 text-white/85 text-[9px] md:text-[10px] font-black flex items-center justify-center backdrop-blur" dir="ltr">{i + 1}</span>
                                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <span className="w-9 h-9 md:w-11 md:h-11 rounded-full bg-[#FF1E42]/30 backdrop-blur border border-[#FF1E42]/70 flex items-center justify-center shadow-[0_0_16px_rgba(255,30,66,0.65)]">
                                                <svg className="w-4 h-4 md:w-5 md:h-5 text-white fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                            </span>
                                        </div>
                                        <div className="absolute bottom-0 inset-x-0 p-2 md:p-3">
                                            <p className="text-[8px] md:text-[11px] font-bold text-white truncate">{clip.title}</p>
                                            <p className="text-[7px] md:text-[10px] text-white/50 font-medium" dir="ltr">{clip.view_count || 0} {lang === 'en' ? 'views' : 'مشاهدة'}</p>
                                        </div>
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Reveal>
    );
};

// --- Platform identity gradients ---
const BRAND_GRADIENTS: Record<string, string> = {
    KICK: 'linear-gradient(135deg, rgba(83,252,24,0.24), rgba(83,252,24,0.04) 55%, transparent)',
    WhatsApp: 'linear-gradient(135deg, rgba(37,211,102,0.26), rgba(37,211,102,0.06) 55%, transparent)',
    X: 'linear-gradient(135deg, rgba(255,255,255,0.14), rgba(255,255,255,0.02) 60%, transparent)',
    Discord: 'linear-gradient(135deg, rgba(88,101,242,0.28), rgba(88,101,242,0.06) 58%, transparent)',
    Twitch: 'linear-gradient(135deg, rgba(145,70,255,0.30), rgba(145,70,255,0.06) 58%, transparent)',
};

const SOCIAL_DESC_EN: Record<string, string> = {
    'المسرح الرئيسي والبث المباشر': 'Main stage & live stream',
    'قناة الواتساب • كل جديد': 'WhatsApp — all new first',
    'الأخبار والتحديثات أول بأول': 'News & updates first',
    'مقر المجتمع • لفل ون': 'Community HQ • Level One',
    'متجر الدعم والتنبيهات الفورية': 'Official tip store & alerts',
    'قناة تويتش • البث المباشر': 'Twitch channel • live stream',
    'قناة سكوف': 'SCOVE Channel',
    'SCOVE HQ': 'SCOVE HQ',
};

const SocialCard: React.FC<{ social: SocialLink; index: number; featured?: boolean; lang: Language }> = ({ social, index, featured = false, lang }) => {
    const [hover, setHover] = useState(false);
    const [launching, setLaunching] = useState(false);
    const [pressed, setPressed] = useState(false);
    const brand = social.hex || '#ffffff';
    const bright = social.name === 'KICK';
    const go = (e: React.MouseEvent) => {
        e.preventDefault();
        if (launching) return;
        setLaunching(true);
        window.setTimeout(() => { window.open(social.url, '_blank', 'noopener,noreferrer'); setLaunching(false); }, 360);
    };
    const active = hover || launching;
    const card = (
        <div className={`card-sheen relative h-full rounded-[22px] border bg-[#0a0a0f]/92 backdrop-blur-xl overflow-hidden transition-all duration-300 group-hover:-translate-y-1 group-active:translate-y-0 group-active:scale-[0.985] ${launching ? 'glitch-active' : ''} ${pressed ? 'scale-[0.985]' : ''}`}
            style={{ borderColor: launching ? brand : active ? `${brand}99` : 'rgba(255,255,255,0.09)', boxShadow: active ? `0 18px 44px -16px ${brand}66, inset 0 1px 0 rgba(255,255,255,0.08)` : '0 10px 28px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.05)' }}>
            <div className="absolute inset-0 pointer-events-none transition-opacity duration-500" style={{ background: BRAND_GRADIENTS[social.name] || `linear-gradient(135deg, ${brand}22, transparent 60%)`, opacity: active ? 1 : 0.75 }} />
            <div className="absolute -end-3 -bottom-5 opacity-[0.07] group-hover:opacity-[0.13] transition-opacity duration-500 pointer-events-none scale-[2.6] origin-bottom" style={{ color: brand }}>
                {social.icon}
            </div>
            <span className="absolute top-0 start-6 end-6 h-[2.5px] rounded-full transition-all duration-500" style={{ background: `linear-gradient(90deg, transparent, ${brand}, transparent)`, opacity: active ? 1 : 0.3, boxShadow: active ? `0 0 18px ${brand}` : 'none' }} />
            {launching && <span className="absolute bottom-0 start-0 h-1 animate-charge z-30" style={{ width: '100%', backgroundColor: brand, boxShadow: `0 0 12px ${brand}` }} />}
            <div className={`relative p-4 sm:p-5 flex flex-col justify-between gap-3 sm:gap-3.5 ${featured ? 'min-h-[140px] sm:min-h-[156px]' : 'min-h-[132px] sm:min-h-[148px]'}`}>
                <div className="flex items-start gap-3 sm:gap-4 min-w-0">
                    <div className={`${featured ? 'w-[54px] h-[54px] sm:w-[68px] sm:h-[68px]' : 'w-[48px] h-[48px] sm:w-[56px] sm:h-[56px]'} rounded-[18px] flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-[1.06] group-hover:-rotate-3`}
                        style={{
                            color: active && bright ? '#000' : brand,
                            background: active && bright ? brand : `linear-gradient(160deg, ${brand}2e, rgba(255,255,255,0.04))`,
                            border: `1.5px solid ${active ? brand : 'rgba(255,255,255,0.13)'}`,
                            boxShadow: active ? `0 0 26px ${brand}55, inset 0 1px 0 rgba(255,255,255,0.25)` : `inset 0 1px 0 rgba(255,255,255,0.08)`
                        }}>
                        {launching
                            ? <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                            : social.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: launching ? brand : active ? brand : 'rgba(255,255,255,0.48)' }}>
                                {launching ? 'OPENING…' : social.name}
                            </span>
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full shrink-0 transition-colors duration-300"
                                style={{ background: active ? brand : `${brand}33`, color: active && bright ? '#000' : brand }} title="Official">
                                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            </span>
                            {featured && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-black px-2 py-[3px] rounded-full bg-[#53FC18]/15 border border-[#53FC18]/45 text-[#53FC18] tracking-[0.14em]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#53FC18] animate-pulse" />MAIN STAGE
                                </span>
                            )}
                        </div>
                        <p className={`font-black text-white truncate leading-tight mt-1 ${featured ? 'text-[19px] min-[400px]:text-[21px] sm:text-2xl' : 'text-[16px] min-[400px]:text-[17px] sm:text-[19px]'}`} dir="ltr">{(lang === 'en' && SOCIAL_DESC_EN[social.username || '']) || social.username}</p>
                    </div>
                    <span className={`shrink-0 inline-flex items-center gap-1.5 h-9 sm:h-10 ps-3 pe-2.5 sm:ps-3.5 sm:pe-3 rounded-full text-[10px] sm:text-[11px] font-black transition-all duration-300 group-hover:gap-2.5`}
                        style={{
                            background: active ? brand : 'rgba(255,255,255,0.06)',
                            color: active ? (bright ? '#000' : '#fff') : 'rgba(255,255,255,0.75)',
                            border: `1.5px solid ${active ? brand : 'rgba(255,255,255,0.14)'}`,
                            boxShadow: active ? `0 0 20px ${brand}66` : 'none'
                        }}>
                        <span>{launching ? '…' : (lang === 'ar' ? 'فتح' : 'Open')}</span>
                        <svg className="w-3.5 h-3.5 rtl:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.6} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                    </span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-black/45 border border-white/10 text-[11px] font-black text-white/90 shrink-0 transition-colors duration-300 group-hover:border-white/25" dir="ltr">
                        <svg className="w-3 h-3" style={{ color: brand }} fill="currentColor" viewBox="0 0 20 20"><path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" /></svg>
                        {social.followerCount && social.followerCount !== '—' ? social.followerCount : '—'}
                    </span>
                    {social.specialDetail && (
                        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-white/[0.04] border border-white/[0.07] text-[10.5px] text-white/55 font-bold truncate min-w-0">
                            <span className="w-1 h-1 rounded-full shrink-0" style={{ background: brand }} aria-hidden="true" />
                            <span className="truncate">{(lang === 'en' && SOCIAL_DESC_EN[social.specialDetail]) || social.specialDetail}</span>
                        </span>
                    )}
                </div>
            </div>
            <span className="absolute bottom-0 start-0 h-[2px] transition-all duration-500" style={{ width: active ? '100%' : '0%', background: brand, boxShadow: `0 0 10px ${brand}` }} />
        </div>
    );
    return (
        <a href={social.url} onClick={go} onMouseEnter={() => setHover(true)} onMouseLeave={() => { setHover(false); setPressed(false); }}
            onTouchStart={() => setPressed(true)} onTouchEnd={() => setPressed(false)}
            style={{ animationDelay: `${Math.min(index * 60, 400)}ms` }}
            className={`group relative block h-full animate-fade-in-up select-none rounded-[22px] ${launching ? 'z-40' : ''}`}
            title={`${social.name} - SCOVE Official`} aria-label={lang === 'ar' ? `تابع سكوف على ${social.name}` : `Visit SCOVE on ${social.name}`}>
            {featured ? (
                <div className="h-full rounded-[24px] p-[1.5px] bg-gradient-to-l from-[#53FC18] via-[#53FC18]/25 to-[#FF1E42]/60 shadow-[0_0_35px_rgba(83,252,24,0.15)]">
                    <div className="h-full rounded-[22.5px] bg-[#0a0a0f]">{card}</div>
                </div>
            ) : (
                <>
                    <div className="absolute -inset-0.5 rounded-[24px] opacity-0 group-hover:opacity-100 group-active:opacity-60 transition-opacity duration-500 blur-xl pointer-events-none" style={{ background: `linear-gradient(135deg, ${brand}44, transparent 65%)` }} />
                    {card}
                </>
            )}
        </a>
    );
};

// ============ SUPPORT — Dokan Store + Alert Tiers ============
const TIERS = [
    { amount: 50, label: '50$', c: '#FFE4E8', glow: 'rgba(255,30,66,0.45)', name: 'SPARK', nameAr: 'شرارة', perk: 'تنبيه أنيق يظهر اسمك في الشات', perkEn: 'Sleek on-screen alert with your name', icon: '✦' },
    { amount: 100, label: '100$', c: '#FF8599', glow: 'rgba(255,107,129,0.5)', name: 'PULSE', nameAr: 'نبضة', perk: 'تنبيه نيون + شكر صوتي مباشر من سكوف', perkEn: 'Crimson alert + live shoutout from SCOVE', icon: '⬣' },
    { amount: 200, label: '200$', c: '#FF4D6A', glow: 'rgba(255,30,66,0.65)', name: 'CRIMSON', nameAr: 'قرمزي', perk: 'تنبيه سينمائي يليق بك — يظهر بشكل احترافي جداً', perkEn: 'Cinematic alert worthy of you — pro on-screen effect', icon: '◈', popular: true },
    { amount: 500, label: '500$', c: '#FF1E42', glow: 'rgba(255,30,66,0.6)', name: 'OVERDRIVE', nameAr: 'أوفردرايف', perk: 'عرض اسمك بحجم الشاشة + مقطع شكر خاص', perkEn: 'Fullscreen takeover + thank-you clip', icon: '⬥' },
    { amount: 1000, label: '1000$', c: '#FFFFFF', glow: 'rgba(255,255,255,0.5)', name: 'LEGEND', nameAr: 'أسطوري', perk: 'دخول قاعة الخلود + فيديو تكريم خاص', perkEn: 'Hall of fame + tribute video', icon: '❖' },
];

const AlertTiers: React.FC<{ title: string; note: string; lang: Language }> = ({ title, note, lang }) => {
    const [active, setActive] = useState(2);
    const max = 1000;
    const isAr = lang === 'ar';
    return (
        <div id="store" className="relative mt-5 md:mt-7 rounded-[28px] border border-[#FF1E42]/20 bg-white/[0.03] backdrop-blur-2xl overflow-hidden scroll-mt-32">
            <div className="absolute -top-24 start-1/4 w-96 h-96 rounded-full bg-[#FF1E42]/[0.10] blur-[110px] pointer-events-none" aria-hidden="true" />
            <div className="absolute -bottom-24 end-0 w-80 h-80 rounded-full bg-[#7A091B]/[0.14] blur-[100px] pointer-events-none" aria-hidden="true" />
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-l from-transparent via-[#FF1E42]/75 to-transparent" aria-hidden="true" />
            <div className="relative p-5 sm:p-7 md:p-8">
                <div className="flex items-center justify-center gap-2.5 mb-1">
                    <span className="w-1.5 h-1.5 rotate-45 bg-[#FF1E42] inline-block" aria-hidden="true" />
                    <p className="text-[11px] md:text-xs font-black text-white/65 tracking-[0.32em] uppercase">{title}</p>
                    <span className="w-1.5 h-1.5 rotate-45 bg-[#FF1E42] inline-block" aria-hidden="true" />
                </div>
                <p className="text-center text-[12px] text-white/45 font-medium mb-6">{isAr ? 'اختر مستوى التنبيه لمعاينة المزايا' : 'Select a tier to preview its perks'}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3" role="list">
                    {TIERS.map((tr, i) => {
                        const on = active === i;
                        const pct = Math.max(8, Math.round((tr.amount / max) * 100));
                        return (
                            <button key={tr.label} role="listitem" onClick={() => setActive(i)}
                                className={`group relative text-start rounded-3xl border p-4 sm:p-5 overflow-hidden transition-all duration-500 active:scale-[0.97] ${on ? 'border-[#FF1E42]/50 bg-white/[0.08] -translate-y-1.5 shadow-[0_24px_60px_-16px_rgba(255,30,66,0.4)]' : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05] hover:-translate-y-1'}`}>
                                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                                    style={{ background: `radial-gradient(220px circle at 50% 0%, ${tr.glow}, transparent 70%)` }} aria-hidden="true" />
                                {tr.popular && (
                                    <span className="absolute top-3 end-3 text-[8px] font-black tracking-[0.18em] px-2 py-1 rounded-full bg-[#FF1E42] text-white shadow-[0_0_18px_rgba(255,30,66,0.7)]">HOT</span>
                                )}
                                <span className="relative w-10 h-10 rounded-2xl flex items-center justify-center text-lg font-black border border-white/15 bg-white/[0.06] transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6"
                                    style={{ color: tr.c, boxShadow: on ? `0 0 24px ${tr.glow}` : 'none' }}>{tr.icon}</span>
                                <p className="relative text-2xl sm:text-[26px] font-black text-white tracking-tight mt-3" dir="ltr">{tr.label}</p>
                                <p className="relative text-[10px] font-black tracking-[0.22em] mt-1" style={{ color: tr.c }} dir="ltr">{tr.name}</p>
                                <p className="relative text-[11px] font-bold text-white/45 mt-0.5">{isAr ? tr.nameAr : tr.name}</p>
                                <div className="relative mt-3 h-1.5 rounded-full bg-white/[0.07] overflow-hidden" dir="ltr">
                                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${tr.c}, ${tr.c}88)`, boxShadow: `0 0 12px ${tr.glow}` }} />
                                </div>
                                <div className={`relative grid transition-all duration-500 overflow-hidden ${on ? 'grid-rows-[1fr] opacity-100 mt-3' : 'grid-rows-[0fr] opacity-0'}`}>
                                    <p className="overflow-hidden text-[11px] leading-relaxed font-medium text-white/75">{isAr ? tr.perk : tr.perkEn}</p>
                                </div>
                                <span className="absolute bottom-0 start-0 h-[2px] transition-all duration-500" style={{ width: on ? '100%' : '0%', background: tr.c, boxShadow: `0 0 12px ${tr.c}` }} aria-hidden="true" />
                            </button>
                        );
                    })}
                </div>
                <p className="text-center text-[10px] text-white/35 mt-5 font-medium">{note}</p>
            </div>
        </div>
    );
};

const DonateGate: React.FC<{
    lang: Language; title: string; titleEn?: string; url: string;
    color: string; color2?: string; label: string;
    markImg?: string; glyph?: string;
    secure: string; cta: string; sub: string; wide?: boolean;
}> = ({ lang, title, titleEn, url, color, color2, label, markImg, glyph = '$', secure, cta, sub, wide = false }) => {
    const [hover, setHover] = useState(false);
    const [busy, setBusy] = useState(false);
    const go = (e: React.MouseEvent) => {
        e.preventDefault(); if (busy) return; setBusy(true);
        window.setTimeout(() => { window.open(url, '_blank', 'noopener,noreferrer'); window.setTimeout(() => setBusy(false), 600); }, 300);
    };
    const ctaBg = color2 ? `linear-gradient(135deg, ${color}, ${color2})` : `linear-gradient(135deg, #fff 0%, ${color} 60%, ${color})`;
    const ctaColor = '#fff';
    return (
        <a href={url} onClick={go} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
            className="group relative block rounded-[28px] transition-transform duration-500 hover:-translate-y-1.5 active:translate-y-0 active:scale-[0.99]" aria-label={`${title} donation`}>
            <div className="absolute -inset-2 rounded-[32px] blur-3xl pointer-events-none transition-opacity duration-700" style={{ background: `linear-gradient(150deg, ${color}44, ${color2 ? color2 + '33' : 'transparent'} 60%, transparent)`, opacity: hover ? 1 : 0.55 }} aria-hidden="true" />
            <div className="card-sheen relative rounded-[28px] border border-[#FF1E42]/25 bg-[#0c080c]/90 backdrop-blur-2xl overflow-hidden transition-all duration-500 group-hover:border-[#FF1E42]/55 group-hover:shadow-[0_30px_80px_-20px_rgba(255,30,66,0.45)]">
                <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(420px circle at 85% -10%, ${color}26, transparent 65%), radial-gradient(320px circle at 0% 110%, ${color2 || color}1f, transparent 60%)` }} aria-hidden="true" />
                <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-l from-transparent via-[#FF1E42]/60 to-transparent" aria-hidden="true" />
                <div className={`relative p-4 sm:p-5 md:p-7 ${wide ? 'lg:flex lg:items-center lg:gap-6' : ''}`}>
                    <div className={`flex items-center gap-3.5 sm:gap-4 ${wide ? 'lg:w-[40%] lg:shrink-0' : ''}`}>
                        <span className={`relative ${wide ? 'w-[64px] h-[64px] sm:w-[76px] sm:h-[76px] lg:w-[88px] lg:h-[88px]' : 'w-[58px] h-[58px] sm:w-20 sm:h-20'} rounded-[20px] flex items-center justify-center shrink-0 overflow-hidden border border-[#FF1E42]/45 bg-black/60 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3`}
                            style={{ boxShadow: hover ? `0 18px 44px -12px ${color}aa, inset 0 1px 0 rgba(255,255,255,0.25)` : `0 12px 30px -12px ${color}77, inset 0 1px 0 rgba(255,255,255,0.15)` }}>
                            {markImg
                                ? <img src={markImg} alt={`${title} logo`} className="w-full h-full object-cover" loading="lazy" />
                                : <span className="text-3xl font-black" style={{ color }}>{glyph}</span>}
                            <span className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
                        </span>
                        <div className="min-w-0 flex-1 text-start">
                            <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-[10px] font-black tracking-[0.3em] uppercase truncate" style={{ color: '#FF6B81' }}>{label}</p>
                                <span className="inline-flex items-center gap-1.5 text-[9px] font-black tracking-[0.2em] px-2 py-1 rounded-full bg-black/55 border border-[#FF1E42]/35 text-white/75 backdrop-blur shrink-0">
                                    <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: color, boxShadow: `0 0 10px ${color}` }} />
                                    {busy ? (lang === 'en' ? 'OPENING…' : 'جاري الفتح…') : 'LIVE'}
                                </span>
                            </div>
                            <div className="flex items-center gap-2.5 flex-wrap mt-1.5">
                                <h3 className={`font-black text-white tracking-tight leading-none ${wide ? 'text-[26px] sm:text-[32px] lg:text-[36px]' : 'text-[23px] sm:text-[30px] md:text-4xl'} break-words`} dir="auto">{title}</h3>
                                {titleEn && (
                                    <span dir="ltr" className="inline-flex items-center h-6 sm:h-7 px-2.5 rounded-lg bg-[#FF1E42]/12 border border-[#FF1E42]/40 text-[10px] sm:text-[11px] font-black tracking-[0.24em] text-[#FF8599] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                                        {titleEn}
                                    </span>
                                )}
                            </div>
                            <p className="text-[12px] text-white/55 font-medium mt-2 leading-relaxed">{sub}</p>
                        </div>
                    </div>
                    <div className={`flex items-center gap-2 mt-4 ${wide ? 'lg:mt-0 lg:flex-1 lg:justify-center lg:flex-nowrap lg:gap-1.5' : 'flex-wrap'}`}>
                        {[(lang === 'en' ? 'Instant alert' : 'تنبيه فوري'), (lang === 'en' ? 'On-screen name' : 'اسمك على الشاشة'), (lang === 'en' ? 'Chat shoutout' : 'شكر في الشات')].map((f) => (
                            <span key={f} className={`inline-flex items-center gap-1.5 font-bold rounded-full bg-white/[0.05] border border-white/10 text-white/65 ${wide ? 'text-[10px] px-2.5 py-1.5 lg:text-[9.5px] lg:px-2 lg:py-1' : 'text-[10px] px-2.5 py-1.5'}`}>
                                <svg className="w-3 h-3 shrink-0" style={{ color: '#FF4D6A' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                {f}
                            </span>
                        ))}
                    </div>
                    <div className={wide ? 'lg:w-[272px] lg:shrink-0' : ''}>
                        <span className={`w-full min-h-[54px] inline-flex items-center justify-between gap-3 rounded-2xl ps-4 sm:ps-5 pe-2 py-2 font-black text-[13px] sm:text-sm transition-all duration-300 group-hover:brightness-110 ${wide ? 'mt-5 lg:mt-0' : 'mt-5'}`}
                            style={{ background: ctaBg, color: ctaColor, boxShadow: hover ? `0 0 32px ${color}88, 0 16px 40px -12px ${color}66` : `0 12px 28px -12px ${color}66` }}>
                            <span className="inline-flex items-center gap-2">
                                {busy
                                    ? <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                                    : null}
                                {cta}
                            </span>
                            <span className="w-11 h-11 rounded-xl bg-black/25 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 rtl:rotate-180">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                            </span>
                        </span>
                        <p className="mt-3 flex items-center justify-center gap-1.5 text-[9px] font-bold tracking-[0.2em] text-white/40 uppercase">
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                            {secure}
                        </p>
                    </div>
                </div>
            </div>
        </a>
    );
};

const SupportArena: React.FC<{ lang: Language }> = ({ lang }) => {
    const t = TRANSLATIONS[lang];
    return (
        <div className="w-full">
            <div className="relative">
                <div className="absolute -top-10 right-0 w-64 h-64 rounded-full bg-[#FF1E42]/15 blur-[90px] animate-aurora pointer-events-none" aria-hidden="true" />
                <div className="absolute -bottom-10 left-0 w-72 h-72 rounded-full bg-[#7A091B]/20 blur-[100px] animate-aurora pointer-events-none" style={{ animationDelay: '-7s' }} aria-hidden="true" />
                <div className="relative" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                    <DonateGate
                        lang={lang}
                        wide
                        title="دوكان"
                        titleEn="DOKAN"
                        url={DOKAN_URL}
                        color="#FF1E42"
                        color2="#7A091B"
                        markImg={DOKAN_LOGO}
                        label="DOKAN • OFFICIAL TIP STORE"
                        secure={lang === 'en' ? 'SECURE • MADA & APPLE PAY' : 'آمن • مدى وآبل باي'}
                        cta={lang === 'en' ? 'Donate via DOKAN' : 'ادعم عبر دوكان'}
                        sub={lang === 'en' ? 'Official Dokan tip store — Mada • Apple Pay • live on-screen alert' : 'دكان الدعم الرسمي لـ SCOVE — مدى • آبل باي • تنبيه فوري على البث'}
                    />
                </div>
            </div>

            <AlertTiers lang={lang} title={t.tiersTitle} note={lang === 'en' ? 'Donations are non-refundable • name appears live on stream' : 'التبرعات غير قابلة للاسترداد • اسمك يظهر مباشرة على البث'} />
        </div>
    );
};

export default function App() {
    const [isHoveringProfile, setIsHoveringProfile] = useState(false);
    const [lang, setLang] = useState<Language>('ar');
    const [branding] = useState({ profileImage: DEFAULT_PROFILE_IMAGE, bannerImage: BANNER_IMAGE });

    const INITIAL_STATS = { KICK: '—', X: '—', Twitch: '—', WhatsApp: '—', Discord: '—' };

    const [socialStats, setSocialStats] = useState<Record<string, string>>(INITIAL_STATS);
    const [socials, setSocials] = useState<SocialLink[]>(() => buildDefaultSocials(INITIAL_STATS));
    const [lastSession, setLastSession] = useState<any>(null);
    const [pastSessions, setPastSessions] = useState<any[]>([]);
    const [clips, setClips] = useState<any[]>([]);

    // Live social counters (X, Twitch, WhatsApp)
    useEffect(() => {
        const apply = (stats: { twitter?: number; twitch?: number; whatsapp?: number }) => {
            setSocialStats(prev => {
                const next = { ...prev };
                if (stats.twitter && stats.twitter > 0) next['X'] = formatFollowerCount(stats.twitter);
                if (stats.twitch && stats.twitch > 0) next['Twitch'] = formatFollowerCount(stats.twitch);
                if (stats.whatsapp && stats.whatsapp > 0) next['WhatsApp'] = formatFollowerCount(stats.whatsapp);
                return next;
            });
        };
        const cached = readSocialCache();
        if (cached) apply(cached);
        let dead = false;
        const refreshSocials = () => {
            getAllSocialMediaStats().then(stats => { if (!dead) apply(stats); }).catch(() => {});
        };
        refreshSocials();
        const socialInterval = setInterval(refreshSocials, SOCIAL_TTL_MS);
        return () => { dead = true; clearInterval(socialInterval); };
    }, []);

    // Discord roster count (discord.gg/scov)
    useEffect(() => {
        let dead = false;
        const fetchDiscord = async () => {
            try {
                const res = await fetch(`https://discord.com/api/v10/invites/${DISCORD_INVITE}?with_counts=true`);
                if (!res.ok) return;
                const j = await res.json();
                const n = Number(j?.approximate_member_count);
                if (!dead && n) setSocialStats(prev => ({ ...prev, 'Discord': formatFollowerCount(n) }));
            } catch { /* keep placeholder */ }
        };
        fetchDiscord();
        const id = setInterval(fetchDiscord, 5 * 60 * 1000);
        return () => { dead = true; clearInterval(id); };
    }, []);

    useEffect(() => {
        setSocials(buildDefaultSocials(socialStats));
    }, [socialStats]);

    const [streamInfo, setStreamInfo] = useState({
        isLive: false,
        viewers: 0,
        title: '',
        category: '',
        tags: ['Live', 'SCOVE', 'Level One'] as string[],
    });
    const t = TRANSLATIONS[lang];

    const fetchKickStatus = useCallback(async () => {
        try {
            const data = await kickFetch(`https://kick.com/api/v2/channels/${CHANNEL_SLUG}`, true);
            const live = data?.livestream || data?.live_stream;
            const liveNow = !!live && (live.is_live === true || live.is_live === 1);
            setStreamInfo({
                isLive: liveNow,
                viewers: liveNow ? (live.viewer_count || 0) : 0,
                title: liveNow ? (live.session_title || live.title || 'SCOVE — عبدالرحمن') : '',
                category: liveNow ? (live.categories?.[0]?.name || 'Just Chatting') : '',
                tags: liveNow && live.tags ? live.tags.map((tg: any) => tg.name || tg) : ['Live', 'SCOVE', 'Level One'],
            });
            if (data) {
                if (data.followers_count !== undefined) {
                    const count = data.followers_count;
                    setSocialStats(prev => ({ ...prev, 'KICK': count >= 1000 ? `${(count / 1000).toFixed(1)}K` : count.toString() }));
                }
                const videosRawDataPromise = kickFetch(`https://kick.com/api/v2/channels/${CHANNEL_SLUG}/videos`, true);
                const clipsRawDataPromise = kickFetch(`https://kick.com/api/v2/channels/${CHANNEL_SLUG}/clips?limit=5`, true);
                const [videosRawData, clipsRawData] = await Promise.all([videosRawDataPromise, clipsRawDataPromise]);
                const videosArray = videosRawData?.videos || (Array.isArray(videosRawData) ? videosRawData : []);
                if (videosArray?.length > 0) { setLastSession(videosArray[0]); setPastSessions(videosArray.slice(1, 4)); }
                else {
                    const streams = data.previous_livestreams || data.recent_streams || [];
                    if (streams?.length > 0) { setLastSession(streams[0]); setPastSessions(streams.slice(1, 4)); }
                }
                const clipsData = clipsRawData?.data || clipsRawData;
                const clipsArray = clipsData?.clips || (Array.isArray(clipsData) ? clipsData : (clipsData?.data && Array.isArray(clipsData.data) ? clipsData.data : []));
                setClips((clipsArray || []).slice(0, 3));
            }
        } catch { /* silent */ }
    }, []);

    useEffect(() => {
        fetchKickStatus();
        const kickInterval = setInterval(fetchKickStatus, 60000);
        return () => clearInterval(kickInterval);
    }, [fetchKickStatus]);

    const handleShare = async () => {
        const shareUrl = typeof window !== 'undefined' ? window.location.origin + '/' : `https://kick.com/${CHANNEL_SLUG}`;
        if (navigator.share) { try { await navigator.share({ title: t.shareTitle, text: t.shareText, url: shareUrl }); } catch { /* dismissed */ } }
        else { try { await navigator.clipboard.writeText(shareUrl); } catch { /* clipboard blocked */ } alert(t.copied); }
    };

    const displayTitle = streamInfo.title || t.defaultStreamTitle;
    const displayCategory = streamInfo.category || t.defaultCategory;
    const kickCard = socials.find(s => s.name === 'KICK');
    const restSocials = socials.filter(s => s.name !== 'KICK');

    useEffect(() => {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }, [lang]);

    useEffect(() => {
        const land = () => {
            const h = window.location.hash;
            if (h && h.startsWith('#')) {
                const id = h.slice(1);
                window.setTimeout(() => {
                    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 120);
            }
        };
        land();
        window.addEventListener('hashchange', land);
        return () => window.removeEventListener('hashchange', land);
    }, []);

    return (
        <div className={`relative min-h-screen w-full overflow-x-hidden ${lang === 'ar' ? 'font-arabic' : 'font-sans'}`}>
            <ArenaBackground />
            <div className="relative z-20">
                <SiteHeader
                    lang={lang}
                    onToggleLang={() => setLang(p => p === 'en' ? 'ar' : 'en')}
                    profileImage={branding.profileImage}
                    headerTitle={t.headerTitle}
                    isLive={streamInfo.isLive}
                    viewers={streamInfo.viewers}
                    statusText={streamInfo.isLive ? t.status : t.statusOffline}
                    onRefresh={() => fetchKickStatus()}
                />
            </div>
            <div className="relative z-10 w-full max-w-[1200px] mx-auto px-3 sm:px-4 md:px-8 pb-10 overflow-clip">

                {/* ===== HERO — Crimson Cyber-HUD Centerpiece ===== */}
                <section id="top" className="relative pt-4 md:pt-20 pb-8 md:pb-12 overflow-clip">
                    <div className="relative mx-auto w-full max-w-3xl text-center">
                        {/* Emblem Seal */}
                        <div className="animate-fade-in relative mx-auto w-fit" onMouseEnter={() => setIsHoveringProfile(true)} onMouseLeave={() => setIsHoveringProfile(false)}>
                            <span className="halo-conic -inset-3" aria-hidden="true" />
                            <span className="profile-3d-ring-inner" aria-hidden="true" />
                            <span className="relative block w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border-2 border-[#FF1E42]/80 shadow-[0_0_60px_rgba(255,30,66,0.55)] bg-black">
                                <img src={branding.profileImage} alt="SCOVE official emblem" className={`w-full h-full object-cover transition-transform duration-700 ${isHoveringProfile ? 'scale-110' : ''}`} loading="eager" />
                            </span>
                            <span className={`absolute -bottom-1 -end-1 flex items-center gap-1 rounded-full border px-2.5 py-1 text-[9px] font-black tracking-[0.18em] ${streamInfo.isLive ? 'border-[#53FC18]/60 bg-black/90 text-[#53FC18]' : 'border-[#FF1E42]/70 bg-black/90 text-[#FF6B81]'}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${streamInfo.isLive ? 'bg-[#53FC18] animate-pulse' : 'bg-[#FF1E42] animate-pulse'}`} />
                                {streamInfo.isLive ? 'LIVE' : 'SCOVE'}
                            </span>
                        </div>

                        <div className="animate-fade-in-up mt-6" style={{ animationDelay: '100ms' }}>
                            <span className="eyebrow-chip">
                                <span className={`w-2 h-2 rounded-full shrink-0 ${streamInfo.isLive ? 'bg-[#53FC18] animate-pulse shadow-[0_0_10px_#53FC18]' : 'bg-[#FF1E42] animate-pulse shadow-[0_0_10px_#FF1E42]'}`} />
                                {t.eyebrow}
                            </span>
                        </div>

                        {/* Giant backdrop word */}
                        <p className="font-gaming text-stroke-ice pointer-events-none select-none absolute inset-x-0 top-[6%] md:top-2 text-[23vw] md:text-[190px] leading-none opacity-20 md:opacity-30" dir="ltr" aria-hidden="true">SCOVE</p>

                        <h1 className="animate-fade-in-up relative font-heading font-black text-white leading-[1.05] tracking-tight text-[clamp(2.8rem,9vw,5.2rem)] mt-3" style={{ animationDelay: '180ms' }}>
                            <span dir="ltr" className="hero-scove inline-block drop-shadow-[0_10px_35px_rgba(255,30,66,0.45)]">
                                SCOVE
                            </span>
                            <span className="flex items-center justify-center gap-3 mt-1 md:mt-2">
                                <span className="hero-kunya-rule l" aria-hidden="true" />
                                <span dir="rtl" className="hero-kunya">عبدالرحمن</span>
                                <span className="hero-kunya-rule r" aria-hidden="true" />
                            </span>
                        </h1>
                        <div className="flex justify-center mt-3" aria-hidden="true">
                            <span className="xt-line">
                                <span className="xt-line-dot" />
                            </span>
                        </div>
                        <p className="animate-fade-in-up text-white/75 text-[15px] md:text-lg leading-relaxed max-w-2xl mt-6 md:mt-7 font-medium mx-auto" style={{ animationDelay: '300ms' }}>{t.bio}</p>

                        {/* Tactical Identity Pills */}
                        <div className="animate-fade-in-up flex flex-wrap justify-center gap-2 sm:gap-2.5 mt-5" style={{ animationDelay: '360ms' }}>
                            {t.tags.map((tag, i) => (
                                <span key={i} className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-[#FF1E42]/40 bg-black/55 backdrop-blur text-[11px] sm:text-xs font-bold text-[#FFE4E8]">
                                    <span className="w-1.5 h-1.5 rotate-45 bg-[#FF1E42]" aria-hidden="true" /><span dir="auto">{tag}</span>
                                </span>
                            ))}
                        </div>

                        {/* Hero Action Deck */}
                        <div className="animate-fade-in-up flex flex-col sm:flex-row justify-center gap-2.5 sm:gap-3 mt-7" style={{ animationDelay: '420ms' }}>
                            <a href={`https://kick.com/${CHANNEL_SLUG}`} target="_blank" rel="noopener noreferrer"
                                className="btn-arena btn-watch inline-flex items-center justify-center gap-3 px-8 py-3.5 rounded-2xl font-black text-[15px] md:text-base active:scale-[0.98]">
                                <span className="play-badge shrink-0">
                                    <svg className="w-4 h-4 fill-current translate-x-[1px]" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                                </span>
                                <span className="watch-label">{t.watchLive}</span>
                                {streamInfo.isLive && streamInfo.viewers > 0 && <span className="rounded-lg bg-[#53FC18]/15 border border-[#53FC18]/35 px-2 py-0.5 text-xs font-black text-[#E2FFCB]" dir="ltr">{streamInfo.viewers.toLocaleString()}</span>}
                            </a>
                            <a href={X_URL} target="_blank" rel="noopener noreferrer"
                                className="btn-arena btn-x inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-2xl font-black text-[15px] md:text-base active:scale-[0.98]">
                                <XIcon className="w-5 h-5 shrink-0" />
                                {t.followX}
                            </a>
                            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"
                                className="btn-arena btn-wa inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-2xl font-black text-[15px] md:text-base active:scale-[0.98]">
                                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                                {lang === 'en' ? 'WhatsApp Channel' : 'قناة الواتساب'}
                                <span className="rounded-lg bg-[#25D366]/15 border border-[#25D366]/35 px-2 py-0.5 text-xs font-black text-[#D8FFE6]" dir="ltr">{socialStats.WhatsApp}</span>
                            </a>
                        </div>

                        {/* Tactical HUD Stat Band */}
                        <div className="animate-fade-in-up citadel-frame rounded-3xl mt-8 md:mt-10 overflow-hidden" style={{ animationDelay: '500ms' }}>
                            {streamInfo.isLive && <div className="h-[3px] bg-gradient-to-l from-[#53FC18] via-[#FF1E42]/60 to-transparent" />}
                            <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-x-reverse divide-[#FF1E42]/20">
                                {[
                                    { v: socialStats['KICK'] || '—', l: t.statsKick },
                                    { v: socialStats.WhatsApp, l: t.statsWhatsApp },
                                    { v: 'LEVEL ONE', l: t.statsRole },
                                    { v: '🇸🇦 KSA', l: lang === 'ar' ? 'المملكة العربية السعودية' : 'Saudi Arabia' },
                                ].map((s, i) => (
                                    <div key={i} className="px-2 sm:px-4 py-4 sm:py-5 text-center min-w-0">
                                        <p className="font-heading text-lg sm:text-xl md:text-2xl font-black text-white truncate" dir="ltr">{s.v}</p>
                                        <p className="text-[9px] md:text-[10px] font-bold text-[#FF6B81]/75 uppercase tracking-[0.2em] mt-1.5 truncate">{s.l}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <Marquee lang={lang} />

                {/* ===== SOCIALS BENTO ===== */}
                <section id="socials" className="pt-12 md:pt-16 scroll-mt-28">
                    <Reveal><SectionHeading no="01" title={t.socialsTitle} sub={t.socialsSub} en="SOCIAL ARENA" /></Reveal>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                        {kickCard && (
                            <Reveal delay={0} className="h-full sm:col-span-2">
                                <SocialCard social={kickCard} index={0} featured lang={lang} />
                            </Reveal>
                        )}
                        {restSocials.map((s, i) => (
                            <Reveal key={s.name} delay={Math.min(i * 60, 300)} className="h-full">
                                <SocialCard social={s} index={i + 1} lang={lang} />
                            </Reveal>
                        ))}
                    </div>
                </section>

                {/* ===== LIVE THEATER ===== */}
                {streamInfo.isLive && (
                    <section id="live" className="pt-12 md:pt-16 scroll-mt-28 animate-slide-down">
                        <Reveal><SectionHeading no="02" title={t.theaterTitle} sub={streamInfo.viewers > 0 ? `${streamInfo.viewers.toLocaleString()} ${t.viewers}` : `@${CHANNEL_SLUG}`} en="LIVE THEATER" /></Reveal>
                        <div className="relative rounded-[28px] p-[1px] bg-gradient-to-b from-[#FF1E42]/70 via-white/10 to-transparent shadow-[0_30px_90px_rgba(255,30,66,0.2)]">
                            <div className="rounded-[27px] bg-[#08080c] overflow-hidden">
                                <div className="flex items-center gap-2.5 px-4 md:px-6 py-3 border-b border-white/[0.07] bg-black/60">
                                    <span className="flex gap-1.5" aria-hidden="true">
                                        <span className="w-2.5 h-2.5 rounded-full bg-[#FF1E42]/90" />
                                        <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                                        <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-[0.24em] text-[#53FC18]" dir="ltr">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#53FC18] animate-pulse" />LIVE
                                    </span>
                                    <span className="ms-auto text-[11px] font-black text-white/45" dir="ltr">{streamInfo.viewers > 0 ? `${streamInfo.viewers.toLocaleString()} ${t.viewers}` : `@${CHANNEL_SLUG}`}</span>
                                </div>
                                <div className="flex flex-col xl:flex-row gap-0">
                                    <div className="flex-1 min-w-0 min-h-0 p-3 md:p-4">
                                        <div className="aspect-video rounded-2xl overflow-hidden bg-black border border-[#FF1E42]/30 shadow-[0_0_30px_rgba(255,30,66,0.18)]">
                                            <StreamPlayer lang={lang} isLive={streamInfo.isLive} viewers={streamInfo.viewers} channelSlug={CHANNEL_SLUG} poster={branding.bannerImage} />
                                        </div>
                                        <div className="p-4 md:p-5 flex flex-col gap-3">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="text-lg md:text-2xl font-black text-white truncate" title={displayTitle}>{displayTitle}</h3>
                                                    <p className="text-sm text-white/50 font-bold mt-1"><span className="ice-text font-black" dir="ltr">SCOVE</span> <span className="text-white/25 mx-1">•</span> {displayCategory}</p>
                                                </div>
                                                <button onClick={handleShare} aria-label="Share"
                                                    className="btn-arena w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 text-white/70 hover:text-white flex items-center justify-center shrink-0">
                                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                                                </button>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/[0.07]">
                                                <span className="px-2.5 py-1 rounded-lg bg-[#FF1E42]/15 border border-[#FF1E42]/35 text-[#FF6B81] text-[10px] font-black uppercase tracking-wider animate-tick">{t.dropsEnabled}</span>
                                                {streamInfo.tags.length > 0
                                                    ? streamInfo.tags.map((tag, i) => <span key={i} className="px-2.5 py-1 rounded-lg bg-white/[0.05] text-white/55 text-[11px] font-bold">#{tag}</span>)
                                                    : <span className="text-white/30 text-xs italic">{t.noTags}</span>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="w-full xl:w-[360px] shrink-0 min-w-0 p-3 md:p-4 xl:ps-0">
                                        <div className="h-[480px] xl:h-[620px] xl:max-h-[78vh] min-h-0">
                                            <Suspense fallback={<div className="w-full h-full rounded-2xl border border-[#FF1E42]/20 bg-[#08080c] animate-pulse" />}>
                                                <ChatWidget lang={lang} channelSlug={CHANNEL_SLUG} />
                                            </Suspense>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* ===== COMMUNITY ===== */}
                <section id="community" className="pt-12 md:pt-16 scroll-mt-28">
                    <Reveal><SectionHeading no="03" title={t.communityTitle} sub={t.communitySub} en="COMMUNITY HQ" /></Reveal>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5">
                        <Reveal delay={0}><Suspense fallback={<div className="w-full h-40 rounded-[26px] border border-white/10 bg-white/[0.02] animate-pulse" />}><DiscordWidget lang={lang} /></Suspense></Reveal>
                        <Reveal delay={100}><Suspense fallback={<div className="w-full h-40 rounded-[26px] border border-white/10 bg-white/[0.02] animate-pulse" />}><XWidget lang={lang} /></Suspense></Reveal>
                    </div>
                </section>

                {/* ===== MODS ===== */}
                <section id="mods" className="pt-12 md:pt-16 scroll-mt-28">
                    <Reveal><SectionHeading no="04" title={t.modsTitle} sub={t.modsSub} en="MOD SQUAD" /></Reveal>
                    <Reveal delay={80}><Suspense fallback={<div className="w-full h-40 rounded-[26px] border border-white/10 bg-white/[0.02] animate-pulse" />}><ModsSection lang={lang} /></Suspense></Reveal>
                </section>

                {/* ===== SUPPORT ===== */}
                <section id="support" className="pt-12 md:pt-16 scroll-mt-28">
                    <Reveal><SectionHeading no="05" title={t.supportTitle} sub={t.supportSub} en="SUPPORT" /></Reveal>
                    <Reveal delay={80}><SupportArena lang={lang} /></Reveal>
                </section>

                {/* ===== HONOR (gifters + last session when offline + botrix chat legends) ===== */}
                <section id="honor" className="pt-12 md:pt-16 scroll-mt-28">
                    <Reveal><SectionHeading no="06" title={t.honorTitle} sub={t.honorSub} en="HALL OF FAME" /></Reveal>
                    <Reveal delay={80}><Suspense fallback={<div className="w-full h-40 rounded-[26px] border border-white/10 bg-white/[0.02] animate-pulse" />}><HonorSection lang={lang} report={!streamInfo.isLive ? (<div id="live" className="scroll-mt-28"><LastSessionReport lang={lang} data={lastSession} clips={clips} past={pastSessions} /></div>) : null} /></Suspense></Reveal>
                </section>

                {/* ===== ARCHIVE ===== */}
                <section id="archive" className="pt-12 md:pt-16 scroll-mt-28">
                    <Reveal><SectionHeading no="07" title={t.archiveTitle} sub={t.archiveSub} en="ARCHIVE" /></Reveal>
                    <Reveal delay={80}><Suspense fallback={<div className="w-full h-40 rounded-[26px] border border-white/10 bg-white/[0.02] animate-pulse" />}><ArchiveSection lang={lang} /></Suspense></Reveal>
                </section>

                {/* ===== FOOTER ===== */}
                <footer className="mt-16 md:mt-24 rounded-[28px] border border-[#FF1E42]/20 bg-black/65 backdrop-blur-xl overflow-hidden relative">
                    <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-l from-transparent via-[#FF1E42]/75 to-transparent" />
                    <div className="p-8 md:p-12 text-center relative">
                        <p className="font-gaming text-[18vw] md:text-[120px] leading-none text-stroke opacity-40 select-none" dir="ltr" aria-hidden="true">SCOVE</p>
                        <p className="hero-kunya -mt-2 md:-mt-4" dir="rtl">عبدالرحمن</p>
                        <div className="flex flex-wrap justify-center gap-2.5 mt-6 md:mt-7 relative">
                            {socials.map(s => (
                                <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.name}
                                    className="btn-arena w-11 h-11 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-white/65 hover:text-white hover:border-[#FF1E42]/60">
                                    <span className="scale-[0.8] block">{s.icon}</span>
                                </a>
                            ))}
                        </div>
                        <p className="text-[11px] font-black tracking-[0.3em] text-white/50 mt-6 uppercase">{t.poweredBy}</p>
                        <p className="text-[11px] text-white/35 mt-1">{t.footer}</p>
                    </div>
                </footer>
            </div>
        </div>
    );
}
