import React from 'react';
import { type CategoryId } from './Types';
import { type CardSocialStat } from './Cardhook';
import Chat from './Chat';
import ReadyScreen from './Ready';

interface Props {
  category: CategoryId;
  path: string[];
  comboKey: string;
  currentAuthor: string;
  isReady: boolean;
  readyToggling: boolean;
  readyOpen: boolean;
  cardChatTarget: { comboKey: string; path: string[] } | null;
  cardReadyTarget: { comboKey: string; path: string[] } | null;
  cardReadyStat?: CardSocialStat;
  cardReadyToggling: boolean;
  onToggleReady: () => Promise<boolean>;
  onCloseReady: () => void;
  onCloseCardChat: () => void;
  onClearCardUnread: (key: string) => void;
  onUnreadChanged?: () => void;
  onGoHubClean: () => void;
  onToggleCardReady: () => Promise<boolean>;
  onCloseCardReady: () => void;
}

export default function Feedmodals(props: Props) {
  return (
    <>
      {props.readyOpen && (
        <ReadyScreen
          category={props.category}
          path={props.path}
          comboKey={props.comboKey}
          currentAuthor={props.currentAuthor}
          isReady={props.isReady}
          readyToggling={props.readyToggling}
          onToggleReady={props.onToggleReady}
          onClose={props.onCloseReady}
        />
      )}

      {props.cardChatTarget && (
        <Chat
          category={props.category}
          path={props.cardChatTarget.path}
          currentAuthor={props.currentAuthor}
          onRead={() => {
            props.onClearCardUnread(props.cardChatTarget!.comboKey);
            props.onUnreadChanged?.();
          }}
          onClose={props.onCloseCardChat}
          onGoHome={props.onGoHubClean}
        />
      )}

      {props.cardReadyTarget && (
        <ReadyScreen
          category={props.category}
          path={props.cardReadyTarget.path}
          comboKey={props.cardReadyTarget.comboKey}
          currentAuthor={props.currentAuthor}
          isReady={Boolean(props.cardReadyStat?.isReady)}
          readyToggling={props.cardReadyToggling}
          onToggleReady={props.onToggleCardReady}
          onClose={props.onCloseCardReady}
        />
      )}
    </>
  );
}
