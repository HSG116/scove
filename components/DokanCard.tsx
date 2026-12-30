import React from 'react';
import { Language } from '../types';

const DOKAN_URL = 'https://tip.dokan.sa/scove1';
const DOKAN_LOGO = '/dokan-scove.png';

const DokanCard: React.FC<{ lang: Language }> = ({ lang }) => {
    const isAr = lang === 'ar';
    const features = isAr
        ? ['تنبيه فوري على البث', 'اسمك يظهر على الشاشة', 'شكر مباشر في الشات']
        : ['Instant alert on stream', 'Your name on screen', 'Live chat shoutout'];
    const payMethods = ['مدى', 'Apple Pay'];

    return (
        <a
            href={DOKAN_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isAr ? 'ادعم SCOVE عبر دكان' : 'Support SCOVE via Dokan'}
            className="group relative block mx-auto w-full max-w-4xl rounded-[28px] transition-transform duration-500 hover:-translate-y-1 active:translate-y-0 active:scale-[0.995]"
        >
            {/* crimson aura */}
            <div
                className="absolute -inset-2 rounded-[36px] blur-3xl opacity-60 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
                style={{ background: 'radial-gradient(60% 80% at 50% 0%, rgba(255,30,66,0.38), transparent 70%)' }}
                aria-hidden="true"
            />

            {/* gradient frame */}
            <div className="relative rounded-[28px] p-[1.5px] bg-gradient-to-br from-[#FF8599] via-[#FF1E42]/60 to-[#7A091B]/25 shadow-[0_30px_70px_-24px_rgba(255,30,66,0.5)]">
                <div className="card-sheen relative rounded-[26.5px] bg-[#080508]/95 backdrop-blur-2xl overflow-hidden" dir={isAr ? 'rtl' : 'ltr'}>
                    <span className="tech-corner tech-corner-tl pointer-events-none" aria-hidden="true" />
                    <span className="tech-corner tech-corner-tr pointer-events-none" aria-hidden="true" />
                    <span className="tech-corner tech-corner-bl pointer-events-none" aria-hidden="true" />
                    <span className="tech-corner tech-corner-br pointer-events-none" aria-hidden="true" />

                    {/* background layers */}
                    <div
                        className="absolute inset-0 pointer-events-none opacity-70"
                        style={{
                            background:
                                'radial-gradient(520px circle at 88% -10%, rgba(255,30,66,0.22), transparent 65%), radial-gradient(380px circle at 0% 115%, rgba(122,9,27,0.35), transparent 62%)',
                        }}
                        aria-hidden="true"
                    />
                    <div
                        className="absolute inset-0 pointer-events-none opacity-[0.5]"
                        style={{
                            backgroundImage:
                                'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
                            backgroundSize: '46px 46px',
                            maskImage: 'radial-gradient(75% 80% at 50% 40%, #000 20%, transparent 100%)',
                            WebkitMaskImage: 'radial-gradient(75% 80% at 50% 40%, #000 20%, transparent 100%)',
                        }}
                        aria-hidden="true"
                    />
                    <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-l from-transparent via-[#FF1E42]/85 to-transparent" aria-hidden="true" />

                    <div className="relative p-4 sm:p-5 lg:p-6">
                        <div className="grid lg:grid-cols-[1.1fr_1fr] lg:gap-6 items-center">
                            {/* Brand block */}
                            <div className="flex items-start gap-3 sm:gap-4 text-start">
                                <span className="relative shrink-0 mt-0.5">
                                    <span
                                        className="absolute -inset-2 rounded-[24px] opacity-70 group-hover:opacity-100 transition-opacity duration-700 blur-md"
                                        style={{
                                            background: 'conic-gradient(from 0deg, transparent, rgba(255,30,66,0.95), rgba(255,107,129,0.9), transparent)',
                                            animation: 'spin 9s linear infinite',
                                        }}
                                        aria-hidden="true"
                                    />
                                    <span className="relative block w-[56px] h-[56px] sm:w-[68px] sm:h-[68px] lg:w-[78px] lg:h-[78px] rounded-[18px] overflow-hidden border border-[#FF1E42]/60 bg-black/70 shadow-[0_14px_34px_-14px_rgba(255,30,66,0.7),inset_0_1px_0_rgba(255,255,255,0.22)] transition-transform duration-500 group-hover:scale-105 group-hover:-rotate-2">
                                        <img
                                            src={DOKAN_LOGO}
                                            alt={isAr ? 'شعار دكان' : 'Dokan logo'}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                        />
                                        <span className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent pointer-events-none" />
                                    </span>
                                </span>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <p className="text-[9px] sm:text-[10px] font-black tracking-[0.26em] uppercase text-[#FF8599]">
                                            {isAr ? 'متجر الدعم الرسمي' : 'OFFICIAL TIP STORE'}
                                        </p>
                                        <span className="inline-flex items-center gap-1.5 text-[8px] font-black tracking-[0.18em] px-2 py-0.5 rounded-full bg-black/55 border border-[#FF1E42]/40 text-white/80 backdrop-blur shrink-0">
                                            <span className="w-1.5 h-1.5 rounded-full bg-[#FF1E42] animate-pulse shadow-[0_0_10px_#FF1E42]" />
                                            LIVE
                                        </span>
                                    </div>

                                    <div className="flex items-end gap-2 flex-wrap mt-1">
                                        <h3
                                            className="font-heading font-black text-[30px] sm:text-[36px] lg:text-[40px] leading-[0.95] tracking-tight"
                                            style={{
                                                background: 'linear-gradient(180deg,#FFFFFF 0%,#FFE4E8 34%,#FF6B81 68%,#FF1E42 100%)',
                                                WebkitBackgroundClip: 'text',
                                                backgroundClip: 'text',
                                                color: 'transparent',
                                                filter: 'drop-shadow(0 4px 18px rgba(255,30,66,0.35))',
                                            }}
                                        >
                                            {isAr ? 'دكان' : 'Dokan'}
                                        </h3>
                                        <span
                                            dir="ltr"
                                            className="mb-1 inline-flex items-center h-5 sm:h-6 px-2 rounded-md bg-[#FF1E42]/12 border border-[#FF1E42]/40 text-[9px] sm:text-[10px] font-black tracking-[0.22em] text-[#FF8599] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                                        >
                                            DOKAN
                                        </span>
                                    </div>

                                    <p className="text-[11px] sm:text-[12px] text-white/60 font-medium mt-1.5 leading-relaxed max-w-sm">
                                        {isAr
                                            ? 'ادعم SCOVE مباشرة عبر دكان — تصل رسالتك وتنبيهك على البث لحظة الدعم.'
                                            : 'Support SCOVE directly via Dokan — your message and alert hit the stream instantly.'}
                                    </p>

                                    <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
                                        {payMethods.map((m) => (
                                            <span
                                                key={m}
                                                dir={m === 'مدى' ? (isAr ? 'rtl' : 'ltr') : 'ltr'}
                                                className="inline-flex items-center gap-1.5 h-6 px-2 rounded-md bg-white/[0.06] border border-white/15 text-[9px] font-black text-white/80"
                                            >
                                                <svg className="w-3 h-3 text-[#FF6B81]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h4m-7 4h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                </svg>
                                                {m}
                                            </span>
                                        ))}
                                        <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-md bg-[#FF1E42]/10 border border-[#FF1E42]/35 text-[9px] font-black text-[#FFB3BF]">
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5c0 4.4-3 8.2-7 10-4-1.8-7-5.6-7-10V6l7-3z" />
                                            </svg>
                                            {isAr ? 'دفع آمن' : 'Secure payment'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Action block */}
                            <div className="mt-4 lg:mt-0">
                                <div className="rounded-[18px] border border-white/10 bg-black/45 backdrop-blur-xl p-3 sm:p-3.5">
                                    <ul className="grid gap-1.5 sm:grid-cols-1 mb-3">
                                        {features.map((f) => (
                                            <li key={f} className="flex items-center gap-2 text-[11px] sm:text-[12px] font-bold text-white/80">
                                                <span className="w-4 h-4 rounded-full bg-[#FF1E42]/15 border border-[#FF1E42]/45 flex items-center justify-center shrink-0">
                                                    <svg className="w-2.5 h-2.5 text-[#FF8599]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </span>
                                                {f}
                                            </li>
                                        ))}
                                    </ul>

                                    <span
                                        className="w-full min-h-[44px] inline-flex items-center justify-between gap-3 rounded-xl ps-4 pe-1.5 py-1.5 font-black text-[13px] sm:text-sm text-white transition-all duration-300 group-hover:brightness-110 shadow-[0_14px_34px_-14px_rgba(255,30,66,0.85),inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-3px_0_rgba(0,0,0,0.28)]"
                                        style={{ background: 'linear-gradient(135deg,#FF6B81 0%,#FF1E42 48%,#7A091B 100%)' }}
                                    >
                                        <span className="inline-flex items-center gap-2">
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                                <path d="M12 21s-7.5-4.6-9.3-9.2C1.3 8 3.7 4.5 7.3 4.5c2 0 3.6 1 4.7 2.5 1.1-1.5 2.7-2.5 4.7-2.5 3.6 0 6 3.5 4.6 7.3C19.5 16.4 12 21 12 21z" />
                                            </svg>
                                            {isAr ? 'ادعم عبر دكان' : 'Donate via Dokan'}
                                        </span>
                                        <span className="w-8 h-8 rounded-lg bg-black/25 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 rtl:rotate-180">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                            </svg>
                                        </span>
                                    </span>

                                    <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
                                        <p className="flex items-center gap-1.5 text-[8px] font-bold tracking-[0.16em] text-white/45 uppercase">
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                            </svg>
                                            {isAr ? 'آمن • مدى وآبل باي' : 'SECURE • MADA & APPLE PAY'}
                                        </p>
                                        <span dir="ltr" className="text-[9px] font-bold text-white/40 tracking-wide">tip.dokan.sa/scove1</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </a>
    );
};

export { DokanCard };
