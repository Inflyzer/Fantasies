import { supabase } from './Db';
import { getRoomKey } from './DmSend';
import { type ChatMessage, type ForwardTarget, getMsgAttachments } from './ChatTypes';

export async function dispatchForwardMessages(
  currentAuthor: string,
  messages: ChatMessage[],
  targets: ForwardTarget[]
) {
  for (const target of targets) {
    for (const msg of messages) {
      const files = getMsgAttachments(msg);
      const first = files[0] || null;
      const fwdAuthor = msg.forwarded_from || msg.author;

      if (target.type === 'direct' && target.peerAuthor) {
        const roomKey = getRoomKey(currentAuthor, target.peerAuthor);
        await supabase.from('direct_messages').insert([
          {
            room_key: roomKey,
            sender: currentAuthor,
            recipient: target.peerAuthor,
            text: msg.text || '',
            file_url: first?.url || null,
            file_name: first?.name || null,
            file_type: first?.type || null,
            attachments: files,
            forwarded_from: fwdAuthor,
          },
        ]);
        await supabase.rpc('mark_direct_read', { p_room_key: roomKey, p_author: currentAuthor });
      } else if (target.type === 'branch' && target.category && target.comboKey) {
        await supabase.from('branch_messages').insert([
          {
            category: target.category,
            combo_key: target.comboKey,
            author: currentAuthor,
            text: msg.text || '',
            file_url: first?.url || null,
            file_name: first?.name || null,
            file_type: first?.type || null,
            attachments: files,
            forwarded_from: fwdAuthor,
          },
        ]);
        if (target.comboKey !== '__GLOBAL__') {
          await supabase
            .from('chat_subs')
            .upsert([{ category: target.category, combo_key: target.comboKey, author: currentAuthor }]);
          await supabase.rpc('mark_chat_read', {
            p_category: target.category,
            p_combo_key: target.comboKey,
            p_author: currentAuthor,
          });
        }
      }
    }
  }
}
