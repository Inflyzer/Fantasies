import React, { useEffect, useRef, useState } from 'react';
import { supabase } from './Db';
import { fetchDirectRooms } from './DmSend';
import { CATEGORIES_META, isValidCategory, type CategoryId } from './Link';
import { type ChatMessage, type ForwardTarget } from './ChatTypes';
import { dispatchForwardMessages } from './ForwardSend';

interface Props {
  open: boolean;
  currentAuthor: string;
  messages: ChatMessage[];
  onClose: () => void;
  onSelectSingle: (target: ForwardTarget) => void;
  onMultiSent: () => void;
}

export default function ForwardModal({
  open,
  currentAuthor,
  messages,
  onClose,
  onSelectSingle,
  onMultiSent,
}: Props) {
  const [tab, setTab] = useState<'direct' | 'branch'>('direct');
  const [query, setQuery] = useState('');
  const [directList, setDirectList] = useState<ForwardTarget[]>([]);
  const [branchList, setBranchList] = useState<ForwardTarget[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);

  const holdTimerRef = useRef<number | null>(null);
  const longPressedRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setSelectedIds(new Set());
    setQuery('');

    fetchDirectRooms(currentAuthor).then((rooms) => {
      setDirectList(
        rooms.map((r) => ({
          type: 'direct',
          title: r.peerAuthor,
          peerAuthor: r.peerAuthor,
        }))
      );
    });

    supabase
      .from('chat_subs')
      .select('category, combo_key')
      .eq('author', currentAuthor)
      .then(({ data }) => {
        const list: ForwardTarget[] = (data || []).map((row: any) => {
          const cat: CategoryId = isValidCategory(row.category) ? row.category : 'fantasies';
          const key = String(row.combo_key);
          const words = key === '__GLOBAL__' ? [] : key.split('|||').filter(Boolean);
          return {
            type: 'branch',
            title: key === '__GLOBAL__' ? `${CATEGORIES_META[cat].icon} Общий чат` : words.join(' + '),
            category: cat,
            path: words,
            comboKey: key,
          };
        });
        setBranchList(list);
      });
  }, [open, currentAuthor]);

  if (!open) return null;

  const getUid = (t: ForwardTarget) =>
    t.type === 'direct' ? `dm:${t.peerAuthor}` : `br:${t.category}:${t.comboKey}`;

  const allTargets = [...directList, ...branchList];
  const isMultiMode = selectedIds.size > 0;

  const toggleSelect = (uid: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const handleTouchStart = (uid: string) => {
    longPressedRef.current = false;
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      longPressedRef.current = true;
      try {
        navigator.vibrate?.(40);
      } catch {}
      toggleSelect(uid);
    }, 360);
  };

  const clearHold = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleRowClick = (t: ForwardTarget) => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }
    const uid = getUid(t);
    if (isMultiMode) {
      toggleSelect(uid);
      return;
    }
    onSelectSingle(t);
  };

  const handleMultiSend = async () => {
    if (sending || selectedIds.size === 0) return;
    setSending(true);
    const chosen = allTargets.filter((t) => selectedIds.has(getUid(t)));
    await dispatchForwardMessages(currentAuthor, messages, chosen);
    setSending(false);
    onMultiSent();
  };

  const cleanQ = query.trim().toLowerCase();
  const baseList = tab === 'direct' ? directList : branchList;
  const filtered = cleanQ
    ? baseList.filter((t) => t.title.toLowerCase().includes(cleanQ))
    : baseList;

  const exactDirectExists = directList.some(
    (t) => t.peerAuthor?.toLowerCase() === cleanQ
  );
  const canCreateNewDirect =
    tab === 'direct' &&
    cleanQ.length > 0 &&
    cleanQ !== currentAuthor.toLowerCase() &&
    !exactDirectExists;

  return (
    <div className="fwd-modal-backdrop" onClick={onClose}>
      <div className="fwd-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="fwd-modal-top">
          <span className="fwd-modal-title">
            {isMultiMode ? `Выбрано: ${selectedIds.size}` : `Переслать (${messages.length})`}
          </span>
          <button type="button" className="btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="fwd-tabs">
          <button
            type="button"
            className={`fwd-tab-btn ${tab === 'direct' ? 'active' : ''}`}
            onClick={() => setTab('direct')}
          >
            Личка
          </button>
          <button
            type="button"
            className={`fwd-tab-btn ${tab === 'branch' ? 'active' : ''}`}
            onClick={() => setTab('branch')}
          >
            Чаты веток
          </button>
        </div>

        <input
          className="input"
          style={{ marginBottom: 0 }}
          placeholder={tab === 'direct' ? 'Поиск по нику...' : 'Поиск по чатам...'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="fwd-list">
          {canCreateNewDirect && (
            <div
              className="fwd-target-row"
              onClick={() =>
                onSelectSingle({
                  type: 'direct',
                  title: query.trim(),
                  peerAuthor: query.trim(),
                })
              }
            >
              <span className="fwd-target-name">Написать: {query.trim()}</span>
              <span className="fwd-target-sub">Новый диалог</span>
            </div>
          )}

          {filtered.length === 0 && !canCreateNewDirect ? (
            <p className="empty-text" style={{ margin: 'auto' }}>
              Список пуст
            </p>
          ) : (
            filtered.map((t) => {
              const uid = getUid(t);
              const checked = selectedIds.has(uid);
              return (
                <div
                  key={uid}
                  className={`fwd-target-row ${checked ? 'is-checked' : ''}`}
                  onTouchStart={() => handleTouchStart(uid)}
                  onTouchEnd={clearHold}
                  onTouchMove={clearHold}
                  onMouseDown={() => handleTouchStart(uid)}
                  onMouseUp={clearHold}
                  onMouseLeave={clearHold}
                  onClick={() => handleRowClick(t)}
                >
                  {isMultiMode && (
                    <span className={`chat-select-check ${checked ? 'checked' : ''}`}>
                      {checked ? '✓' : ''}
                    </span>
                  )}
                  <span className="fwd-target-name">{t.title}</span>
                  {t.type === 'branch' && t.category && (
                    <span className="fwd-target-sub">{CATEGORIES_META[t.category].icon}</span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {isMultiMode && (
          <button
            type="button"
            className="fwd-send-multi-btn"
            disabled={sending}
            onClick={handleMultiSend}
          >
            {sending ? 'Отправка...' : `Отправить (${selectedIds.size})`}
          </button>
        )}
      </div>
    </div>
  );
}
