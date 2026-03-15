import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';

const geminiApiKey = process.env.GEMINI_API_KEY;
const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const { url, content, type } = await request.json();

    if (!content && !url) {
      return NextResponse.json({ error: 'Content or URL is required' }, { status: 400 });
    }

    let title: string | null = null;

    if (geminiApiKey) {
      try {
        const genAI = new GoogleGenerativeAI(geminiApiKey);

        if (url && url.includes('youtube.com') || url?.includes('youtu.be')) {
          const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

          const prompt = `Analyze this YouTube video and provide a clear, descriptive title (max 60 characters) that captures the main topic or content. Video URL: ${url}`;

          const result = await model.generateContent(prompt);
          const response = await result.response;
          title = response.text().trim().replace(/^["']|["']$/g, '');
        } else if (content) {
          const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

          let prompt = '';
          if (type === 'text' || type === 'idea') {
            prompt = `Create a short, catchy title (max 40 characters) for this note or idea: "${content}"`;
          } else {
            prompt = `Create a clear, descriptive title (max 60 characters) for this content: "${content}"`;
          }

          const result = await model.generateContent(prompt);
          const response = await result.response;
          title = response.text().trim().replace(/^["']|["']$/g, '');
        }
      } catch (geminiError) {
        console.error('Gemini error:', geminiError);
      }
    }

    if (!title && anthropicApiKey) {
      try {
        const anthropic = new Anthropic({
          apiKey: anthropicApiKey,
        });

        let prompt = '';
        if (type === 'text' || type === 'idea') {
          prompt = `Create a short, catchy title (max 40 characters) for this note or idea: "${content || url}"`;
        } else {
          prompt = `Create a clear, descriptive title (max 60 characters) for this content: "${content || url}"`;
        }

        const message = await anthropic.messages.create({
          model: 'claude-3-haiku-20240307',
          max_tokens: 100,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
        });

        const textContent = message.content.find(block => block.type === 'text');
        if (textContent && 'text' in textContent) {
          title = textContent.text.trim().replace(/^["']|["']$/g, '');
        }
      } catch (claudeError) {
        console.error('Claude error:', claudeError);
      }
    }

    if (!title) {
      return NextResponse.json(
        { error: 'No AI service available or all services failed' },
        { status: 503 }
      );
    }

    return NextResponse.json({
      title,
      aiGenerated: true,
    });

  } catch (error) {
    console.error('AI title generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate title' },
      { status: 500 }
    );
  }
}
