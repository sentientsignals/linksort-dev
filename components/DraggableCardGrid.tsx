'use client';

import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Card from './Card';
import { supabase } from '@/lib/supabase';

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

interface SortableCardProps {
  card: CardData;
  onDelete: (id: string) => void;
}

function SortableCard({ card, onDelete }: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card
        id={card.id}
        type={card.type}
        title={card.title}
        description={card.description}
        thumbnail_url={card.thumbnail_url}
        image_url={card.image_url}
        gradient_seed={card.gradient_seed}
        url={card.url}
        platform={card.platform}
        embed_url={card.embed_url}
        metadata={card.metadata}
        onDelete={() => onDelete(card.id)}
      />
    </div>
  );
}

interface DraggableCardGridProps {
  initialCards: CardData[];
  userId: string;
  listId?: string | null;
}

export default function DraggableCardGrid({ initialCards, userId, listId }: DraggableCardGridProps) {
  const [cards, setCards] = useState(initialCards);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = cards.findIndex((c) => c.id === active.id);
      const newIndex = cards.findIndex((c) => c.id === over.id);

      const newCards = arrayMove(cards, oldIndex, newIndex);
      setCards(newCards);

      const updates = newCards.map((card, index) => ({
        id: card.id,
        position: index,
      }));

      for (const update of updates) {
        await supabase
          .from('cards')
          .update({ position: update.position })
          .eq('id', update.id);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this card?')) {
      return;
    }

    const { error } = await supabase.from('cards').delete().eq('id', id);

    if (!error) {
      setCards((prev) => prev.filter((c) => c.id !== id));
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={cards.map((c) => c.id)} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {cards.map((card) => (
            <SortableCard key={card.id} card={card} onDelete={handleDelete} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
