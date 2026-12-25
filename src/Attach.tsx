import React from 'react';
import AudioPlayer from './AudioPlayer';

export interface AttachmentItem {
  url: string;
  name: string;
  type: string;
}

export function MsgFile({
  file,
  onPreview,
}: {
  file: AttachmentItem;
  onPreview: (url: string) => void;
}) {
  const type = file.type || '';
  const name = file.name || 'Файл';

  if (type.startsWith('image/')) {
    return (
      <img
        src={file.url}
        alt={name}
        loading="lazy"
        decoding="async"
        className="chat-attachment-img"
        onClick={() => onPreview(file.url)}
      />
    );
  }

  if (type.startsWith('video/')) {
    return (
      <video
        src={file.url}
        controls
        playsInline
        preload="none"
        className="chat-attachment-video"
      />
    );
  }

  if (type.startsWith('audio/')) {
    return <AudioPlayer src={file.url} />;
  }

  return (
    <a
      href={file.url}
      target="_blank"
      rel="noopener noreferrer"
      download={name}
      className="chat-attachment-file"
    >
      <span className="chat-file-icon">📄</span>
      <span className="chat-file-name">{name}</span>
    </a>
  );
}
