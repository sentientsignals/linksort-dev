'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { signOut } from '@/lib/auth';
import DraggableCardGrid from '@/components/DraggableCardGrid';
import AddCardModal from '@/components/AddCardModal';
import { cacheCard, clearOldCache } from '@/lib/indexeddb';

interface CardData {
  id: string;
  type: string;
  title: string;
  description?: string | null;
  thumbnail_url?: string | null;
  image_url?: string | null;
  gradient_seed?: string | null;
  url?: string | null;
  platform?: string | null;
  embed_url?: string | null;
  metadata?: Record<string, any>;
  position: number;
}

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [cards, setCards] = useState<CardData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const initAuth = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();

      if (!currentUser) {
        router.push('/');
        return;
      }

      setUser(currentUser);
      await loadCards(currentUser.id);
      await clearOldCache();
      setIsLoading(false);

      const channel = supabase
        .channel('cards-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'cards',
            filter: `user_id=eq.${currentUser.id}`,
          },
          () => {
            loadCards(currentUser.id);
          }
        )
        .subscribe();

      return () => {
        channel.unsubscribe();
      };
    };

    initAuth();
  }, [router]);

  const loadCards = async (userId: string) => {
    const { data, error } = await supabase
      .from('cards')
      .select('*')
      .eq('user_id', userId)
      .is('list_id', null)
      .order('position', { ascending: true });

    if (data && !error) {
      setCards(data);

      for (const card of data) {
        await cacheCard({
          id: card.id,
          title: card.title,
          description: card.description,
          thumbnail_url: card.thumbnail_url,
          type: card.type,
          platform: card.platform,
          url: card.url,
        });
      }
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-white text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-white">LinkSort</h1>
          <button
            onClick={handleSignOut}
            className="text-white/60 hover:text-white text-sm transition-colors"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {cards.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-white/60 mb-4">No cards yet. Add your first one!</p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors font-medium"
            >
              Add Card
            </button>
          </div>
        ) : (
          <DraggableCardGrid
            initialCards={cards}
            userId={user.id}
            listId={null}
          />
        )}
      </main>

      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center text-3xl transition-all hover:scale-110 active:scale-95"
      >
        +
      </button>

      <AddCardModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        userId={user?.id}
        listId={null}
        onCardAdded={() => loadCards(user.id)}
      />
    </div>
  );
}
