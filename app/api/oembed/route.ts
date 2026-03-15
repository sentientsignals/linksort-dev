import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { url, platform } = await request.json();

    if (!url || !platform) {
      return NextResponse.json({ error: 'URL and platform are required' }, { status: 400 });
    }

    let oembedUrl: string | null = null;

    switch (platform) {
      case 'youtube':
        oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
        break;
      case 'vimeo':
        oembedUrl = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`;
        break;
      case 'tiktok':
        oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
        break;
      case 'twitter':
        oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}`;
        break;
      default:
        return NextResponse.json({ error: 'Platform not supported for oEmbed' }, { status: 400 });
    }

    const response = await fetch(oembedUrl);

    if (!response.ok) {
      throw new Error(`oEmbed fetch failed: ${response.status}`);
    }

    const data = await response.json();

    return NextResponse.json({
      title: data.title || 'Untitled',
      thumbnailUrl: data.thumbnail_url,
      embedHtml: data.html,
      width: data.width,
      height: data.height,
      authorName: data.author_name,
      authorUrl: data.author_url,
      providerName: data.provider_name,
    });

  } catch (error) {
    console.error('oEmbed error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch oEmbed data' },
      { status: 500 }
    );
  }
}
