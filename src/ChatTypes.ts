import { type AttachmentItem } from './Attach';
import { type CategoryId } from './Link';

export interface QuoteItem {
  id: string;
  author: string;
  text: string;
}

export interface ChatMessage {
  id: string;
  seq_id?: number;
  author: string;
  text: string;
  created_at: string;
  file_url?: string | null;
  file_name?: string | null;
  file_type?: string | null;
  attachments?: AttachmentItem[] | null;
  quotes?: QuoteItem[] | null;
  forwarded_from?: string | null;
}

export interface ForwardTarget {
  type: 'direct' | 'branch';
  title: string;
  peerAuthor?: string;
  category?: CategoryId;
  path?: string[];
  comboKey?: string;
}

export interface PendingForwardBatch {
  messages: ChatMessage[];
}

export function getMsgAttachments(m: ChatMessage): AttachmentItem[] {
  if (Array.isArray(m.attachments) && m.attachments.length > 0) return m.attachments;
  if (m.file_url) {
    return [{ url: m.file_url, name: m.file_name || 'Файл', type: m.file_type || '' }];
  }
  return [];
}

export function formatQuotePreview(m: ChatMessage): string {
  const clean = (m.text || '').trim();
  if (clean) return clean.length > 90 ? clean.slice(0, 90) + '…' : clean;
  const files = getMsgAttachments(m);
  if (files.length === 0) return 'Сообщение';
  const t = files[0].type || '';
  if (t.startsWith('image/')) return files.length > 1 ? `📷 Фото (${files.length})` : '📷 Фото';
  if (t.startsWith('video/')) return '🎬 Видео';
  if (t.startsWith('audio/')) return '🎤 Голосовое сообщение';
  return `📎 ${files[0].name || 'Файл'}`;
}
