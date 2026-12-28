import React, { useEffect, useState } from 'react';
import { type CategoryId } from './Types';
import { fetchUserIdentities, formatAuthorNick, type UserIdentityRecord } from './Identity';
import { SparkArt } from './Arts';

interface Props {
  messages: { id: string; author: string; text: string; created_at: string }[];
  currentAuthor: string;
  category?: CategoryId;
  searchQuery: string;
  formatMsgTime: (iso: string) => string;
  renderHighlighted: (text: string, query: string) => React.ReactNode;
  onSelectResult: (msgId: string) => void;
}

export default function Searchlist({
  messages,
  currentAuthor,
  category,
  searchQuery,
  formatMsgTime,
  renderHighlighted,
  onSelectResult,
}: Props) {
  const [identities, setIdentities] = useState<Map<string, UserIdentityRecord>>(new Map());

  const q = searchQuery.trim().toLowerCase();
  const matches = q
    ? messages
        .filter((m) => (m.text || '').toLowerCase().includes(q))
        .slice()
        .reverse()
    : [];

  useEffect(() => {
    if (matches.length === 0) return;
    let cancelled = false;
    const authors = Array.from(new Set(matches.map((m) => m.author).filter(Boolean)));
    if (authors.length === 0) return;

    fetchUserIdentities(authors).then((map) => {
      if (!cancelled) setIdentities(map);
    });

    return () => {
      cancelled = true;
    };
  }, [q, messages.length]);

  if (!q) {
    return (
      <div className="chat-search-results">
        <p className="chat-empty">Введите текст для поиска</p>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="chat-search-results">
        <p className="chat-empty">Ничего не найдено</p>
      </div>
    );
  }

  return (
    <div className="chat-search-results">
      {matches.map((m) => {
        const isMine = m.author === currentAuthor;
        const rec = identities.get(m.author.toLowerCase());
        const avatarUrl = rec?.avatarUrl || null;
        const senderLabel = isMine
          ? 'Ты'
          : formatAuthorNick(
              m.author,
              rec,
              category ? 'category' : 'direct',
              category
            );
        return (
          <div
            key={m.id}
            className="chat-search-item"
            onClick={() => onSelectResult(m.id)}
          >
            <div className={`chat-search-item-avatar ${!avatarUrl ? 'is-placeholder' : ''}`}>
              {avatarUrl ? <img src={avatarUrl} alt={senderLabel} /> : <SparkArt />}
            </div>
            <div className="chat-search-item-body">
              <div className="chat-search-item-head">
                <span className={`chat-search-item-author ${isMine ? 'is-mine' : ''}`}>
                  {senderLabel}
                </span>
                <span className="chat-search-item-time">{formatMsgTime(m.created_at)}</span>
              </div>
              <div className="chat-search-item-text">
                {renderHighlighted(m.text, searchQuery)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
