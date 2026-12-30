import React from 'react';

const EMOJI_LIST = [
  '😀', '😂', '🤣', '😊', '😍', '🥰', '😘', '😜',
  '🤪', '🤩', '🥳', '😎', '🤔', '🤨', '😐', '🙄',
  '😏', '😒', '😔', '😢', '😭', '😤', '😡', '🤬',
  '🤯', '😳', '🥵', '🥶', '😱', '😴', '🤤', '🤢',
  '🤡', '👻', '💀', '👽', '🤖', '💩', '❤️', '🧡',
  '💛', '💚', '💙', '💜', '🖤', '🤍', '💔', '❤️‍🔥',
  '💋', '💯', '💢', '💥', '💫', '💦', '💤', '🔥',
  '✨', '🎉', '🎊', '🎁', '🏆', '🥇', '🎯', '🚀',
  '👍', '👎', '👏', '🙌', '🤝', '🙏', '💪', '🤞',
  '✌️', '🤟', '🤘', '👌', '🤌', '👈', '👉', '👆',
  '👇', '✋', '👋', '🫶', '👀', '🧠', '🌹', '🍷',
  '🍾', '🍻', '☕', '🍕', '🍔', '🍓', '🍑', '🍌',
];

interface Props {
  onPick: (emoji: string) => void;
}

export default function EmojiBar({ onPick }: Props) {
  return (
    <div className="chat-emoji-panel" role="region" aria-label="Выбор смайлов">
      <div className="chat-emoji-grid">
        {EMOJI_LIST.map((em) => (
          <button
            key={em}
            type="button"
            className="chat-emoji-btn"
            onClick={() => onPick(em)}
          >
            {em}
          </button>
        ))}
      </div>
    </div>
  );
}
