import React, { useEffect, useState } from 'react';
import { supabase } from './Client';
import { type DirectRoomItem } from './Dmlist';
import { SparkArt } from './Arts';

interface GlobalDmHit {
  id: string;
  roomKey: string;
  peerAuthor: string;
  peerAvatar: string | null;
  sender: string;
  text: string;
  time: string;
}

interface Props {
  rooms: DirectRoomItem[];
  currentAuthor: string;
  searchQuery: string;
  onSelectHit: (peerAuthor: string, msgId: string) => void;
}

function formatHitTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return time;
  return `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })}, ${time}`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlighted(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={i} className="chat-search-mark">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export default function Dmhits({
  rooms,
  currentAuthor,
  searchQuery,
  onSelectHit,
}: Props) {
  const [hits, setHits] = useState<GlobalDmHit[]>([]);
  const [searching, setSearching] = useState(false);

  const q = searchQuery.trim();

  useEffect(() => {
    if (!q) {
      setHits([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);

    const timer = window.setTimeout(async () => {
      const visibleMap = new Map(rooms.map((r) => [r.roomKey, r]));
      const visibleKeys = Array.from(visibleMap.keys());
      if (visibleKeys.length === 0) {
        if (!cancelled) {
          setHits([]);
          setSearching(false);
        }
        return;
      }

      const { data } = await supabase
        .from('direct_messages')
        .select('id, room_key, sender, text, created_at')
        .in('room_key', visibleKeys)
        .ilike('text', `%${q}%`)
        .order('created_at', { ascending: false })
        .limit(80);

      if (cancelled) return;

      const mapped: GlobalDmHit[] = (data || []).map((row: any) => {
        const room = visibleMap.get(String(row.room_key));
        return {
          id: String(row.id),
          roomKey: String(row.room_key),
          peerAuthor: room?.peerAuthor || '',
          peerAvatar: room?.peerAvatar || null,
          sender: String(row.sender || ''),
          text: String(row.text || ''),
          time: formatHitTime(row.created_at),
        };
      });

      setHits(mapped);
      setSearching(false);
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q, rooms]);

  if (!q) {
    return (
      <div className="direct-rooms-frame is-empty">
        <p className="empty-text">Введи слово для поиска</p>
      </div>
    );
  }

  if (searching) {
    return (
      <div className="direct-rooms-frame is-empty">
        <p className="empty-text">Ищем...</p>
      </div>
    );
  }

  if (hits.length === 0) {
    return (
      <div className="direct-rooms-frame is-empty">
        <p className="empty-text">Ничего не найдено</p>
      </div>
    );
  }

  return (
    <div className="direct-rooms-list">
      {hits.map((hit) => {
        const senderPrefix =
          hit.sender.toLowerCase() === currentAuthor.toLowerCase()
            ? 'Ты: '
            : `${hit.sender}: `;
        return (
          <div
            key={hit.id}
            className="direct-room-card"
            onClick={() => onSelectHit(hit.peerAuthor, hit.id)}
          >
            <div className={`direct-room-avatar ${!hit.peerAvatar ? 'is-placeholder' : ''}`}>
              {hit.peerAvatar ? (
                <img src={hit.peerAvatar} alt={hit.peerAuthor} />
              ) : (
                <SparkArt />
              )}
            </div>

            <div className="direct-room-body">
              <div className="direct-room-row">
                <span className="direct-room-name">{hit.peerAuthor}</span>
                {hit.time && <span className="direct-room-time">{hit.time}</span>}
              </div>

              <div className="direct-room-row">
                <span className="direct-room-last">
                  <span className="direct-hit-sender">{senderPrefix}</span>
                  {renderHighlighted(hit.text, searchQuery)}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
