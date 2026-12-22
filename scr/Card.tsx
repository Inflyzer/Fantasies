import React, { useState } from 'react';
import { buildMenuShareUrl, shareLink } from './Link';

export interface FeedCardItem {
  text: string;
    hasNext: boolean;
      cardComboKey: string;
        nextCount: number;
          targetPath: string[];
          }

          interface Props {
            card: FeedCardItem;
              likesCount: number;
                isLiked: boolean;
                  isLiking: boolean;
                    isBookmarked: boolean;
                      isBookmarking: boolean;
                        onSelect: (text: string) => void;
                          onToggleLike: (e: React.MouseEvent, targetComboKey: string) => void;
                            onToggleBookmark: (e: React.MouseEvent, targetComboKey: string) => void;
                            }

                            export default function FeedCard({
                              card,
                                likesCount,
                                  isLiked,
                                    isLiking,
                                      isBookmarked,
                                        isBookmarking,
                                          onSelect,
                                            onToggleLike,
                                              onToggleBookmark,
                                              }: Props) {
                                                const [copied, setCopied] = useState(false);

                                                  const handleShare = (e: React.MouseEvent) => {
                                                      e.stopPropagation();
                                                          const url = buildMenuShareUrl(card.targetPath);
                                                              const title = card.targetPath.join(' + ');
                                                                  shareLink(url, title, () => {
                                                                        setCopied(true);
                                                                              setTimeout(() => setCopied(false), 2000);
                                                                                  });
                                                                                    };

                                                                                      return (
                                                                                          <div
                                                                                                className={`word-card ${card.nextCount === 0 ? 'last' : ''} ${card.text.length > 25 ? 'long-text' : ''}`}
                                                                                                      onClick={() => onSelect(card.text)}
                                                                                                          >
                                                                                                                <span className="word-card-text">{card.text}</span>

                                                                                                                      <div className="word-card-footer">
                                                                                                                              {card.nextCount > 0 && (
                                                                                                                                        <span className="card-meta-pill">↳ {card.nextCount}</span>
                                                                                                                                                )}

                                                                                                                                                        <button
                                                                                                                                                                  type="button"
                                                                                                                                                                            className="card-meta-pill card-share-btn"
                                                                                                                                                                                      onClick={handleShare}
                                                                                                                                                                                                title="Поделиться веткой"
                                                                                                                                                                                                        >
                                                                                                                                                                                                                  {copied ? '✓' : '↗'}
                                                                                                                                                                                                                          </button>

                                                                                                                                                                                                                                  <button
                                                                                                                                                                                                                                            type="button"
                                                                                                                                                                                                                                                      className={`card-meta-pill card-bookmark-btn ${isBookmarked ? 'bookmarked' : ''}`}
                                                                                                                                                                                                                                                                onClick={(e) => onToggleBookmark(e, card.cardComboKey)}
                                                                                                                                                                                                                                                                          disabled={isBookmarking}
                                                                                                                                                                                                                                                                                    title={isBookmarked ? 'Убрать из закладок' : 'В закладки'}
                                                                                                                                                                                                                                                                                            >
                                                                                                                                                                                                                                                                                                      {isBookmarked ? '★' : '☆'}
                                                                                                                                                                                                                                                                                                              </button>

                                                                                                                                                                                                                                                                                                                      <button
                                                                                                                                                                                                                                                                                                                                type="button"
                                                                                                                                                                                                                                                                                                                                          className={`card-meta-pill card-like-btn ${isLiked ? 'liked' : ''}`}
                                                                                                                                                                                                                                                                                                                                                    onClick={(e) => onToggleLike(e, card.cardComboKey)}
                                                                                                                                                                                                                                                                                                                                                              disabled={isLiking}
                                                                                                                                                                                                                                                                                                                                                                      >
                                                                                                                                                                                                                                                                                                                                                                                {isLiked ? '❤️' : '🤍'} {likesCount}
                                                                                                                                                                                                                                                                                                                                                                                        </button>
                                                                                                                                                                                                                                                                                                                                                                                              </div>
                                                                                                                                                                                                                                                                                                                                                                                                  </div>
                                                                                                                                                                                                                                                                                                                                                                                                    );
                                                                                                                                                                                                                                                                                                                                                                                                    }
                                                                                                                                                                                                                                                                                                                                                                                                    