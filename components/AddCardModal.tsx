'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { generateGradientSeed } from '@/lib/gradient';

interface AddCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  listId?: string | null;
  onCardAdded: () => void;
}

export default function AddCardModal({ isOpen, onClose, userId, listId, onCardAdded }: AddCardModalProps) {
  const [url, setUrl] = useState('');
  const [textContent, setTextContent] = useState('');
  const [cardType, setCardType] = useState<'url' | 'text' | 'idea'>('url');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (cardType === 'url' && url) {
        const scrapeResponse = await fetch('/api/scrape', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        });

        if (!scrapeResponse.ok) {
          throw new Error('Failed to scrape URL');
        }

        const scrapeData = await scrapeResponse.json();

        let finalTitle = scrapeData.title;
        let aiGenerated = false;

        if (!finalTitle || finalTitle === 'Untitled' || finalTitle.split(' ').length < 4) {
          try {
            const aiResponse = await fetch('/api/ai-title', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url, content: scrapeData.description, type: scrapeData.type }),
            });

            if (aiResponse.ok) {
              const aiData = await aiResponse.json();
              finalTitle = aiData.title;
              aiGenerated = true;
            }
          } catch (error) {
            console.error('AI title generation failed:', error);
          }
        }

        const { data: cards } = await supabase
          .from('cards')
          .select('position')
          .eq('user_id', userId)
          .eq('list_id', listId || null)
          .order('position', { ascending: false })
          .limit(1);

        const maxPosition = cards && cards.length > 0 ? cards[0].position : -1;

        await supabase.from('cards').insert({
          user_id: userId,
          list_id: listId,
          url,
          type: scrapeData.type,
          platform: scrapeData.platform,
          title: finalTitle,
          description: scrapeData.description,
          thumbnail_url: scrapeData.thumbnail,
          embed_url: scrapeData.embedUrl,
          ai_generated_title: aiGenerated,
          position: maxPosition + 1,
        });

      } else if ((cardType === 'text' || cardType === 'idea') && textContent) {
        let title = textContent.substring(0, 60);
        let aiGenerated = false;
        let imageUrl: string | null = null;

        try {
          const aiResponse = await fetch('/api/ai-title', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: textContent, type: cardType }),
          });

          if (aiResponse.ok) {
            const aiData = await aiResponse.json();
            title = aiData.title;
            aiGenerated = true;
          }
        } catch (error) {
          console.error('AI title generation failed:', error);
        }

        try {
          const imageResponse = await fetch('/api/generate-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description: textContent }),
          });

          if (imageResponse.ok) {
            const imageData = await imageResponse.json();
            imageUrl = imageData.imageUrl;
          }
        } catch (error) {
          console.error('Image generation failed:', error);
        }

        const { data: cards } = await supabase
          .from('cards')
          .select('position')
          .eq('user_id', userId)
          .eq('list_id', listId || null)
          .order('position', { ascending: false })
          .limit(1);

        const maxPosition = cards && cards.length > 0 ? cards[0].position : -1;

        await supabase.from('cards').insert({
          user_id: userId,
          list_id: listId,
          type: cardType,
          title,
          description: textContent,
          image_url: imageUrl,
          gradient_seed: imageUrl ? null : generateGradientSeed(title),
          ai_generated_title: aiGenerated,
          position: maxPosition + 1,
        });
      }

      onCardAdded();
      setUrl('');
      setTextContent('');
      onClose();
    } catch (error) {
      console.error('Failed to add card:', error);
      alert('Failed to add card. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-zinc-900 w-full sm:w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">Add Card</h2>
          <button
            onClick={onClose}
            className="text-white/60 hover:text-white text-2xl w-8 h-8"
          >
            ×
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setCardType('url')}
            className={`flex-1 py-2 px-4 rounded-lg transition-colors ${
              cardType === 'url' ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-white/60'
            }`}
          >
            URL
          </button>
          <button
            onClick={() => setCardType('text')}
            className={`flex-1 py-2 px-4 rounded-lg transition-colors ${
              cardType === 'text' ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-white/60'
            }`}
          >
            Text
          </button>
          <button
            onClick={() => setCardType('idea')}
            className={`flex-1 py-2 px-4 rounded-lg transition-colors ${
              cardType === 'idea' ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-white/60'
            }`}
          >
            Idea
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {cardType === 'url' ? (
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste URL here..."
              className="w-full bg-zinc-800 text-white border border-zinc-700 rounded-lg px-4 py-3 mb-4 focus:outline-none focus:border-blue-600"
              required
              autoFocus
            />
          ) : (
            <textarea
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder={cardType === 'idea' ? 'Write your idea...' : 'Write your note...'}
              className="w-full bg-zinc-800 text-white border border-zinc-700 rounded-lg px-4 py-3 mb-4 focus:outline-none focus:border-blue-600 min-h-[120px]"
              required
              autoFocus
            />
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-zinc-800 text-white rounded-lg hover:bg-zinc-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || (cardType === 'url' ? !url : !textContent)}
              className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Adding...' : 'Add Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
