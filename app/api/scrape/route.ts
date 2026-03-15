import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import * as cheerio from 'cheerio';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function detectPlatform(url: string): string | null {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();

    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'youtube';
    if (hostname.includes('vimeo.com')) return 'vimeo';
    if (hostname.includes('tiktok.com')) return 'tiktok';
    if (hostname.includes('twitter.com') || hostname.includes('x.com')) return 'twitter';
    if (hostname.includes('instagram.com')) return 'instagram';
    if (hostname.includes('linkedin.com')) return 'linkedin';
    if (hostname.includes('reddit.com')) return 'reddit';
    if (hostname.includes('facebook.com')) return 'facebook';
    if (hostname.includes('twitch.tv')) return 'twitch';
    if (hostname.includes('github.com')) return 'github';

    return null;
  } catch {
    return null;
  }
}

function getCardType(ogType: string | null, platform: string | null, url: string): string {
  if (platform === 'youtube' || platform === 'vimeo' || platform === 'tiktok' || platform === 'twitch') {
    return 'video';
  }

  if (platform === 'twitter' || platform === 'instagram' || platform === 'linkedin') {
    return 'profile';
  }

  if (ogType?.includes('video')) return 'video';
  if (ogType?.includes('image')) return 'image';
  if (ogType?.includes('article')) return 'article';

  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
  if (imageExtensions.some(ext => url.toLowerCase().includes(ext))) {
    return 'image';
  }

  return 'article';
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    const { data: cached, error: cacheError } = await supabase
      .from('scrape_cache')
      .select('*')
      .eq('url', url)
      .maybeSingle();

    if (cached && !cacheError) {
      const platform = detectPlatform(url);
      const type = getCardType(cached.og_type, platform, url);

      return NextResponse.json({
        title: cached.og_title || 'Untitled',
        description: cached.og_description,
        thumbnail: cached.og_image,
        platform,
        type,
        embedUrl: cached.og_video,
        cached: true,
      });
    }

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; LinkSort/1.0; +https://linksort.app)',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.status}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    const ogTitle = $('meta[property="og:title"]').attr('content') ||
                    $('meta[name="twitter:title"]').attr('content') ||
                    $('title').text() ||
                    null;

    const ogDescription = $('meta[property="og:description"]').attr('content') ||
                          $('meta[name="twitter:description"]').attr('content') ||
                          $('meta[name="description"]').attr('content') ||
                          null;

    const ogImage = $('meta[property="og:image"]').attr('content') ||
                    $('meta[name="twitter:image"]').attr('content') ||
                    $('link[rel="icon"]').attr('href') ||
                    $('link[rel="shortcut icon"]').attr('href') ||
                    null;

    const ogType = $('meta[property="og:type"]').attr('content') || null;

    const ogVideo = $('meta[property="og:video"]').attr('content') ||
                    $('meta[property="og:video:url"]').attr('content') ||
                    null;

    const platform = detectPlatform(url);

    await supabase.from('scrape_cache').insert({
      url,
      og_title: ogTitle,
      og_description: ogDescription,
      og_image: ogImage,
      og_type: ogType,
      og_video: ogVideo,
      platform,
      metadata: {},
    });

    const type = getCardType(ogType, platform, url);

    return NextResponse.json({
      title: ogTitle || 'Untitled',
      description: ogDescription,
      thumbnail: ogImage,
      platform,
      type,
      embedUrl: ogVideo,
      cached: false,
    });

  } catch (error) {
    console.error('Scrape error:', error);
    return NextResponse.json(
      { error: 'Failed to scrape URL' },
      { status: 500 }
    );
  }
}
