export type CategoryId = 'startups' | 'travel' | 'stories' | 'fantasies';

export type ProfileThemeId = 'malachite' | 'startups' | 'travel' | 'stories' | 'fantasies';

export type ProfileBios = Partial<Record<ProfileThemeId, string>>;

export type ProfileNicks = Partial<Record<ProfileThemeId, string>>;

export type NickDisplayMode = 'category' | 'theme';

export type UserGender = 'male' | 'female';

export type RouteView =
  | 'hub'
  | 'feed'
  | 'create'
  | 'manage'
  | 'chats'
  | 'direct'
  | 'bookmarks'
  | 'profile';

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

export interface AttachmentItem {
  url: string;
  name: string;
  type: string;
}

export interface UploadedAttachment extends AttachmentItem {
  storagePath: string;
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
}

export interface PendingFileItem {
  id: string;
  name: string;
  type: string;
  previewUrl: string;
  progress: number;
  uploading: boolean;
  uploaded: UploadedAttachment | null;
}

export interface UserPhoto {
  id: string;
  author: string;
  url: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
}
