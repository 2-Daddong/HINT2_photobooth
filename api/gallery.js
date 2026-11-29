import { list } from '@vercel/blob';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({error:'GET only'});
  if (process.env.ENABLE_PUBLIC_SHARE !== 'true') return res.status(403).json({error:'공유 기능 비활성화'});
  try {
    const photos = [];
    let cursor;
    do {
      const result = await list({prefix:'photos/', limit:1000, ...(cursor ? {cursor} : {})});
      for (const blob of result.blobs) {
        if (/^photos\/[^/]+\.(jpe?g|png|webp)$/i.test(blob.pathname)) photos.push(blob);
      }
      if (!result.hasMore) break;
      if (!result.cursor || result.cursor === cursor) throw Error('Invalid pagination cursor');
      cursor = result.cursor;
    } while (true);
    photos.sort((a,b)=>new Date(b.uploadedAt)-new Date(a.uploadedAt)||a.pathname.localeCompare(b.pathname));
    return res.status(200).json({photos:[...new Set(photos.map(b=>b.url))]});
  } catch (e) {
    console.error('[Gallery]',e);
    return res.status(500).json({error:'사진 목록 조회 실패'});
  }
}
