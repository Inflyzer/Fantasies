import React, { useState, useEffect } from 'react';
import { supabase } from './Db';
import { useHistoryGuard } from './Route';
import { CATEGORIES_META, type CategoryId } from './Link';
import FloorBuilder, { type BlockItem } from './Form';
import MyList from './List';

export interface Fantasy {
  id: string;
  author: string;
  category: CategoryId;
  steps: string[][];
}

interface Props {
  mode: 'create' | 'manage';
  category: CategoryId;
  currentAuthor: string;
  myFantasies: Fantasy[];
  prefixPath?: string[];
  onDone: (stayInManage?: boolean) => void;
  onDeleted: (id: string) => void;
}

export const FLOOR_SEP = '|||';

function makeChainSignature(floors: string[][]): string {
  return floors
    .map((fl) =>
      fl
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean)
        .sort()
        .join('|||')
    )
    .filter(Boolean)
    .join('###');
}

const CREATE_TITLES: Record<CategoryId, string> = {
  startups: 'Новая идея',
  travel: 'Новый маршрут',
  stories: 'Новый сюжет',
  fantasies: 'Новая фантазия',
};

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
  const [floors, setFloors] = useState<BlockItem[][]>([[{ text: '', locked: false }]]);
  const [editingItem, setEditingItem] = useState<Fantasy | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const activeCategory: CategoryId = editingItem ? editingItem.category : category;

  useEffect(() => {
    if (mode === 'create' && !editingItem) {
      setBasket([...prefixPath]);
      setFloors([[{ text: '', locked: false }]]);
    }
  }, [mode, prefixPath, editingItem]);

  useHistoryGuard(Boolean(editingItem), '__editFantasy', () => {
    setEditingItem(null);
    setBasket([]);
    setFloors([[{ text: '', locked: false }]]);
    return true;
  });

  const startEdit = (item: Fantasy) => {
    setEditingItem(item);
    setBasket([]);
    setFloors(
      item.steps.length > 0
        ? item.steps.map((fl) => fl.map((text) => ({ text, locked: false })))
        : [[{ text: '', locked: false }]]
    );
  };

  const cancelEdit = () => {
    if (window.history.state?.__editFantasy) {
      window.history.back();
      return;
    }
    setEditingItem(null);
    setBasket([]);
    setFloors([[{ text: '', locked: false }]]);
    if (mode === 'create') onDone(false);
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
        if (fl.length === 1 && !fl[0].locked && fl[0].text.trim() === '') {
          return [{ text: word, locked: true }];
        }
        return [{ text: word, locked: true }, ...fl];
      })
    );
  };

  const returnToBasket = (floorIdx: number, blockIdx: number, word: string) => {
    setBasket((prev) => [...prev, word]);
    setFloors((prev) =>
      prev.map((fl, fIdx) => {
        if (fIdx !== floorIdx) return fl;
        const filtered = fl.filter((_, bIdx) => bIdx !== blockIdx);
        return filtered.length > 0 ? filtered : [{ text: '', locked: false }];
      })
    );
  };

  const handleRemoveFloor = (floorIdx: number) => {
    const returnedWords = floors[floorIdx].filter((b) => b.locked).map((b) => b.text);
    if (returnedWords.length > 0) setBasket((prev) => [...prev, ...returnedWords]);
    setFloors((prev) => prev.filter((_, fIdx) => fIdx !== floorIdx));
  };

  const handleSave = async () => {
    if (basket.length > 0) return alert('Распредели все блоки из корзины по этажам перед публикацией!');

    const cleanFloors = floors
      .map((fl) => fl.map((b) => b.text.trim()).filter(Boolean))
      .filter((fl) => fl.length > 0);

    if (!cleanFloors.length) return alert('Напиши хотя бы один блок!');

    const newSignature = makeChainSignature(cleanFloors);
    const isDuplicate = myFantasies.some(
      (item) =>
        item.id !== editingItem?.id &&
        item.category === activeCategory &&
        makeChainSignature(item.steps) === newSignature
    );
    if (isDuplicate) return alert('У тебя уже есть такая запись в этой категории!');

    const packedSteps = cleanFloors.map((fl) => fl.join(FLOOR_SEP));
    const wasEditing = Boolean(editingItem);

    setSaving(true);
    const { error } = editingItem
      ? await supabase.from('chains').update({ steps: packedSteps }).eq('id', editingItem.id)
      : await supabase
          .from('chains')
          .insert([{ author: currentAuthor, category: activeCategory, steps: packedSteps }]);
    setSaving(false);

    if (!error) {
      setEditingItem(null);
      setBasket([]);
      setFloors([[{ text: '', locked: false }]]);
      onDone(wasEditing);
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

  if (mode === 'create' || editingItem) {
    const isBranching = !editingItem && prefixPath.length > 0;
    const catMeta = CATEGORIES_META[activeCategory];
    const builderTitle = editingItem
      ? `${catMeta.icon} Редактирование`
      : isBranching
      ? `${catMeta.icon} Продолжение ветки`
      : `${catMeta.icon} ${CREATE_TITLES[activeCategory]}`;

    return (
      <div className={editingItem ? catMeta.themeClass : undefined} style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
        <FloorBuilder
          title={builderTitle}
          isBranching={isBranching}
          basket={basket}
          floors={floors}
          saving={saving}
          submitLabel={editingItem ? 'Сохранить изменения' : 'Опубликовать'}
          onMoveFromBasket={moveFromBasketToFloor}
          onReturnToBasket={returnToBasket}
          onFloorsChange={setFloors}
          onRemoveFloor={handleRemoveFloor}
          onSave={handleSave}
          onCancel={cancelEdit}
        />
      </div>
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
