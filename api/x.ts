// Vercel Edge Function — X (Twitter) profile proxy
// GET /api/x?handle=SCOVE_  ->  normalized profile (no CORS issues in the browser)
export const config = {
  runtime: 'edge',
};

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

async function getJson(url: string, timeoutMs = 9000): Promise<any | null> {
  const c = new AbortController();
  const timer = setTimeout(() => c.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': UA },
      signal: c.signal,
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(request: Request) {
  const { searchParams } = new URL(request.url);
  const handle = (searchParams.get('handle') || 'SCOVE_').replace(/^@/, '').replace(/[^A-Za-z0-9_]/g, '') || 'SCOVE_';

  // FixTweet v2 and v1 are flaky (intermittent 404): retry a few rounds,
  // then fall back to the old syndication follow-button feed.
  let u: any = null;
  for (let round = 0; round < 3 && !u; round++) {
    for (const url of [
      `https://api.fxtwitter.com/2/profile/${handle}`,
      `https://api.fxtwitter.com/${handle}`,
    ]) {
      const j = await getJson(url, 5000);
      if (j?.user) { u = j.user; break; }
    }
  }
  if (!u) {
    const j = await getJson(
      `https://cdn.syndication.twimg.com/widgets/followbutton/info.json?screen_names=${handle}`,
      6000
    );
    if (Array.isArray(j) && j[0]) {
      const s = j[0];
      u = {
        name: s.name,
        screen_name: s.screen_name,
        description: s.description,
        location: s.location,
        joined: s.created_at,
        followers: s.followers_count,
        following: s.friends_count,
        tweets: s.statuses_count,
        avatar_url: s.profile_image_url_https,
        verified: s.verified,
      };
    }
  }

  if (!u) return json({ error: 'profile unavailable' }, 502);

  const avatar = String(u.avatar_url || u.avatar || '').replace('_normal.', '_400x400.');
  const bannerRaw = u.banner_url || u.banner || '';
  const bannerUrl = bannerRaw ? (/\/\d+x\d+$/.test(bannerRaw) ? bannerRaw : `${bannerRaw}/1500x500`) : '';
  const websiteRaw =
    u.website?.display_url || u.website?.url || (typeof u.website === 'string' ? u.website : '');

  return json(
    {
      profile: {
        name: u.name || handle,
        screen_name: u.screen_name || handle,
        description: u.description || '',
        location: u.location || '',
        joined: String(u.joined ?? u.joined_at ?? ''),
        followers: Number(u.followers ?? u.followers_count) || 0,
        following: Number(u.following ?? u.friends ?? u.friends_count) || 0,
        tweets: Number(u.tweets ?? u.statuses ?? u.statuses_count) || 0,
        likes: Number(u.likes) || 0,
        avatar_url: avatar,
        banner_url: bannerUrl,
        website: websiteRaw,
        website_url: u.website?.url || (typeof u.website === 'string' ? u.website : ''),
        verified: Boolean(u.verification?.verified ?? u.verified ?? false),
      },
      updatedAt: new Date().toISOString(),
    },
    200,
    { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=1800' }
  );
}
