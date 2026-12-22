import React, { useState, useEffect, useRef } from 'react';
import { supabase } from './Db';
import FloorBuilder, { type BlockItem } from './Form';
import MyList from './List';

export interface Fantasy {
  id: string;
  author: string;
  steps: string[][];
}

interface Props {
  mode: 'create' | 'manage';
  currentAuthor: string;
  allFantasies: Fantasy[];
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

export default function Manage({
  mode,
  currentAuthor,
  myFantasies,
  prefixPath = [],
  onDone,
  onDeleted,
}: Props) {
  const [basket, setBasket] = useState<string[]>([]);
  const [floors, setFloors] = useState<BlockItem[][]>([[{ text: '', locked: false }]]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const editingIdRef = useRef(editingId);
  editingIdRef.current = editingId;

  useEffect(() => {
    if (mode === 'create' && !editingId) {
      setBasket([...prefixPath]);
      setFloors([[{ text: '', locked: false }]]);
    }
  }, [mode, prefixPath, editingId]);

  useEffect(() => {
    if (!editingId) return;
    window.history.pushState({ __inApp: true, __editFantasy: true }, '', window.location.href);

    const handlePop = (e: PopStateEvent) => {
      if (!editingIdRef.current) return;
      e.stopImmediatePropagation();
      setEditingId(null);
      setBasket([]);
      setFloors([[{ text: '', locked: false }]]);
    };

    window.addEventListener('popstate', handlePop, true);
    return () => window.removeEventListener('popstate', handlePop, true);
  }, [editingId]);

  const startEdit = (item: Fantasy) => {
    setEditingId(item.id);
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
    setEditingId(null);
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
      (item) => item.id !== editingId && makeChainSignature(item.steps) === newSignature
    );
    if (isDuplicate) return alert('У тебя уже есть такая фантазия!');

    const packedSteps = cleanFloors.map((fl) => fl.join(FLOOR_SEP));
    const wasEditing = Boolean(editingId);

    setSaving(true);
    const { error } = editingId
      ? await supabase.from('chains').update({ steps: packedSteps }).eq('id', editingId)
      : await supabase.from('chains').insert([{ author: currentAuthor, steps: packedSteps }]);
    setSaving(false);

    if (!error) {
      setEditingId(null);
      setBasket([]);
      setFloors([[{ text: '', locked: false }]]);
      onDone(wasEditing);
    } else {
      alert('Ошибка: ' + error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить эту фантазию навсегда?')) return;
    setDeletingId(id);
    const { error } = await supabase.from('chains').delete().eq('id', id);
    setDeletingId(null);

    if (!error) onDeleted(id);
    else alert('Ошибка удаления: ' + error.message);
  };

  if (mode === 'create' || editingId) {
    const isBranching = !editingId && prefixPath.length > 0;
    return (
      <FloorBuilder
        title={editingId ? 'Редактирование фантазии' : isBranching ? 'Продолжение ветки' : 'Новая фантазия'}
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
