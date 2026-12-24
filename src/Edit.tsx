import React, { useState, useEffect } from 'react';
import { supabase } from './Db';
import { useHistoryGuard } from './Route';
import { CATEGORY_META, type CategoryId } from './Link';
import { packFloors } from './Tree';
import FloorBuilder, { type FloorDraft } from './Form';
import MyList from './List';

export interface FantasyFloor {
  mode: 'all' | 'any';
  words: string[];
}

export interface Fantasy {
  id: string;
  author: string;
  category: CategoryId;
  steps: FantasyFloor[];
}

interface Props {
  mode: 'create' | 'manage';
  category: CategoryId;
  currentAuthor: string;
  myFantasies: Fantasy[];
  prefixPath?: string[];
  onDone: (stayInManage?: boolean, targetCategory?: CategoryId) => void;
  onDeleted: (id: string) => void;
}

export const FLOOR_SEP = '|||';

function makeChainSignature(floors: FantasyFloor[]): string {
  return floors
    .map((fl) => {
      const words = fl.words
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean)
        .sort()
        .join('|||');
      return words ? `${fl.mode}:${words}` : '';
    })
    .filter(Boolean)
    .join('###');
}

const emptyFloors = (): FloorDraft[] => [
  { mode: 'all', blocks: [{ text: '', locked: false }] },
];

export default function Manage({
  mode,
  category,
  currentAuthor,
  myFantasies,
  prefixPath = [],
  onDone,
  onDeleted,
}: Props) {
  const [basket, setBasket] = useState<string[]>([]);
  const [floors, setFloors] = useState<FloorDraft[]>(emptyFloors);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<CategoryId>(category);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'create' && !editingId) {
      setBasket([...prefixPath]);
      setFloors(emptyFloors());
    }
  }, [mode, prefixPath, editingId]);

  useHistoryGuard(Boolean(editingId), '__editFantasy', () => {
    setEditingId(null);
    setBasket([]);
    setFloors(emptyFloors());
    return true;
  });

  const startEdit = (item: Fantasy) => {
    setEditingId(item.id);
    setEditingCategory(item.category || category);
    setBasket([]);
    setFloors(
      item.steps.length > 0
        ? item.steps.map((fl) => ({
            mode: fl.mode === 'any' ? 'any' : 'all',
            blocks: fl.words.map((text) => ({ text, locked: false })),
          }))
        : emptyFloors()
    );
  };

  const cancelEdit = () => {
    if (window.history.state?.__editFantasy) {
      window.history.back();
      return;
    }
    setEditingId(null);
    setBasket([]);
    setFloors(emptyFloors());
    if (mode === 'create') onDone(false, category);
  };

  const moveFromBasketToFloor = (word: string, targetFloorIdx: number) => {
    setBasket((prev) => {
      const idx = prev.indexOf(word);
      if (idx === -1) return prev;
      const copy = [...prev];
      copy.splice(idx, 1);
      return copy;
    });

    setFloors((prev) =>
      prev.map((fl, fIdx) => {
        if (fIdx !== targetFloorIdx) return fl;
        if (fl.blocks.length === 1 && !fl.blocks[0].locked && fl.blocks[0].text.trim() === '') {
          return { ...fl, blocks: [{ text: word, locked: true }] };
        }
        return { ...fl, blocks: [{ text: word, locked: true }, ...fl.blocks] };
      })
    );
  };

  const returnToBasket = (floorIdx: number, blockIdx: number, word: string) => {
    setBasket((prev) => [...prev, word]);
    setFloors((prev) =>
      prev.map((fl, fIdx) => {
        if (fIdx !== floorIdx) return fl;
        const filtered = fl.blocks.filter((_, bIdx) => bIdx !== blockIdx);
        return {
          ...fl,
          blocks: filtered.length > 0 ? filtered : [{ text: '', locked: false }],
        };
      })
    );
  };

  const handleRemoveFloor = (floorIdx: number) => {
    const returnedWords = floors[floorIdx].blocks.filter((b) => b.locked).map((b) => b.text);
    if (returnedWords.length > 0) setBasket((prev) => [...prev, ...returnedWords]);
    setFloors((prev) => prev.filter((_, fIdx) => fIdx !== floorIdx));
  };

  const handleSave = async () => {
    if (basket.length > 0) return alert('Распредели все блоки из корзины по этажам перед публикацией!');

    const cleanFloors: FantasyFloor[] = floors
      .map((fl) => ({
        mode: fl.mode,
        words: fl.blocks.map((b) => b.text.trim()).filter(Boolean),
      }))
      .filter((fl) => fl.words.length > 0);

    if (!cleanFloors.length) return alert('Напиши хотя бы один блок!');

    const activeCat = editingId ? editingCategory : category;
    const newSignature = makeChainSignature(cleanFloors);
    const isDuplicate = myFantasies.some(
      (item) =>
        item.id !== editingId &&
        item.category === activeCat &&
        makeChainSignature(item.steps) === newSignature
    );
    if (isDuplicate) return alert('У тебя уже есть такая запись в этой категории!');

    const packedSteps = packFloors(cleanFloors);
    const wasEditing = Boolean(editingId);

    setSaving(true);
    const { error } = editingId
      ? await supabase.from('chains').update({ steps: packedSteps }).eq('id', editingId)
      : await supabase
          .from('chains')
          .insert([{ author: currentAuthor, category: activeCat, steps: packedSteps }]);
    setSaving(false);

    if (!error) {
      setEditingId(null);
      setBasket([]);
      setFloors(emptyFloors());
      onDone(wasEditing, activeCat);
    } else {
      alert('Ошибка: ' + error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить эту запись навсегда?')) return;
    setDeletingId(id);
    const { error } = await supabase.from('chains').delete().eq('id', id);
    setDeletingId(null);

    if (!error) onDeleted(id);
    else alert('Ошибка удаления: ' + error.message);
  };

  if (mode === 'create' || editingId) {
    const isBranching = !editingId && prefixPath.length > 0;
    const meta = CATEGORY_META[editingId ? editingCategory : category];
    const formTitle = editingId
      ? 'Редактирование'
      : isBranching
      ? `Продолжение • ${meta.title}`
      : meta.newTitle;

    return (
      <FloorBuilder
        title={formTitle}
        isBranching={isBranching}
        basket={basket}
        floors={floors}
        saving={saving}
        submitLabel={editingId ? 'Сохранить изменения' : 'Опубликовать'}
        onMoveFromBasket={moveFromBasketToFloor}
        onReturnToBasket={returnToBasket}
        onFloorsChange={setFloors}
        onRemoveFloor={handleRemoveFloor}
        onSave={handleSave}
        onCancel={cancelEdit}
      />
    );
  }

  return (
    <MyList
      items={myFantasies}
      deletingId={deletingId}
      onEdit={startEdit}
      onDelete={handleDelete}
    />
  );
}
