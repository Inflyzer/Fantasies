import { supabase } from './Client';
import { type CategoryId, type ChatMessage } from './Types';
import { recordBranchView } from './Stats';

const PAGE_SIZE = 50;

export function extractStoragePathsFromMessage(msg: ChatMessage): string[] {
  const urls: string[] = [];
  if (Array.isArray(msg.attachments)) {
    for (const a of msg.attachments) if (a?.url) urls.push(a.url);
  }
  if (msg.file_url) urls.push(msg.file_url);

  const paths = new Set<string>();
  const marker = '/chat-files/';
  for (const url of urls) {
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      const raw = url.slice(idx + marker.length).split('?')[0];
      if (raw) paths.add(decodeURIComponent(raw));
    }
  }
  return Array.from(paths);
}

export async function fetchBranchChatMeta(
  category: CategoryId,
  comboKey: string,
  currentAuthor: string
) {
  if (currentAuthor) {
    await recordBranchView(category, comboKey, currentAuthor);
  }

  const [subRes, likesRes, viewsRes] = await Promise.all([
    supabase
      .from('chat_subs')
      .select('combo_key')
      .eq('category', category)
      .eq('combo_key', comboKey)
      .eq('author', currentAuthor)
      .maybeSingle(),
    supabase
      .from('branch_likes')
      .select('author')
      .eq('category', category)
      .eq('combo_key', comboKey),
    supabase
      .from('branch_views')
      .select('author')
      .eq('category', category)
      .eq('combo_key', comboKey),
  ]);

  const list = likesRes.data || [];
  const normAuthor = currentAuthor ? currentAuthor.trim().toLowerCase() : '';
  const vList = viewsRes.data || [];
  const viewsCount = vList.filter(
    (v: any) => !normAuthor || String(v.author || '').trim().toLowerCase() !== normAuthor
  ).length;

  return {
    isSubscribed: Boolean(subRes.data),
    likesCount: list.length,
    isLiked: list.some((l: any) => l.author === currentAuthor),
    viewsCount,
  };
}

export async function fetchInitialBranchMessages(
  category: CategoryId,
  comboKey: string,
  currentAuthor: string
) {
  const [subRes, latestRes] = await Promise.all([
    supabase
      .from('chat_subs')
      .select('last_read_seq')
      .eq('category', category)
      .eq('combo_key', comboKey)
      .eq('author', currentAuthor)
      .maybeSingle(),
    supabase
      .from('branch_messages')
      .select('id, seq_id, author, text, created_at, file_url, file_name, file_type, attachments')
      .eq('category', category)
      .eq('combo_key', comboKey)
      .order('seq_id', { ascending: false })
      .limit(PAGE_SIZE + 1),
  ]);

  const hasSubRow = Boolean(subRes.data);
  const lastReadSeq = Number(subRes.data?.last_read_seq || 0);
  const rawLatest = latestRes.data || [];
  let more = rawLatest.length > PAGE_SIZE;
  let pageRows = rawLatest.slice(0, PAGE_SIZE).reverse();

  const oldestLoadedSeq = pageRows.length > 0 ? Number(pageRows[0].seq_id || 0) : 0;
  const hasUnreadAbove =
    hasSubRow &&
    pageRows.length > 0 &&
    oldestLoadedSeq > lastReadSeq + 1 &&
    pageRows.some(
      (r: any) =>
        Number(r.seq_id || 0) > lastReadSeq &&
        String(r.author || '').toLowerCase() !== currentAuthor.toLowerCase()
    );

  if (hasUnreadAbove) {
    const { data: unreadAll } = await supabase
      .from('branch_messages')
      .select('id, seq_id, author, text, created_at, file_url, file_name, file_type, attachments')
      .eq('category', category)
      .eq('combo_key', comboKey)
      .gt('seq_id', lastReadSeq)
      .order('seq_id', { ascending: true });

    if (unreadAll && unreadAll.length > 0) {
      pageRows = unreadAll;
      const firstSeq = Number(unreadAll[0].seq_id || 0);
      if (firstSeq > 1) {
        const { data: beforeCheck } = await supabase
          .from('branch_messages')
          .select('id')
          .eq('category', category)
          .eq('combo_key', comboKey)
          .lt('seq_id', firstSeq)
          .limit(1);
        more = Boolean(beforeCheck && beforeCheck.length > 0);
      } else {
        more = false;
      }
    }
  }

  const mapped: ChatMessage[] = pageRows as ChatMessage[];
  const firstUnread = hasSubRow
    ? mapped.find(
        (m) =>
          Number(m.seq_id || 0) > lastReadSeq &&
          m.author.toLowerCase() !== currentAuthor.toLowerCase()
      )
    : undefined;

  return {
    messages: mapped,
    hasMoreOlder: more,
    firstUnreadId: firstUnread ? firstUnread.id : null,
  };
}

export async function fetchOlderBranchMessages(
  category: CategoryId,
  comboKey: string,
  oldest: ChatMessage
) {
  const oldestSeq = Number(oldest.seq_id || 0);
  let query = supabase
    .from('branch_messages')
    .select('id, seq_id, author, text, created_at, file_url, file_name, file_type, attachments')
    .eq('category', category)
    .eq('combo_key', comboKey);

  if (oldestSeq > 0) {
    query = query.lt('seq_id', oldestSeq).order('seq_id', { ascending: false });
  } else {
    query = query.lt('created_at', oldest.created_at).order('created_at', { ascending: false });
  }

  const { data } = await query.limit(PAGE_SIZE + 1);
  const rows = data || [];
  return {
    hasMoreOlder: rows.length > PAGE_SIZE,
    olderMapped: rows.slice(0, PAGE_SIZE).reverse() as ChatMessage[],
  };
}
