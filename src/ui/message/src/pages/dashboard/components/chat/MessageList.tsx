import { type RefObject } from 'react';
import { type Message, type Attachment } from '@/services/api';
import { MessageSquareIcon } from 'lucide-react';
import MessageBubble from './MessageBubble';

interface MessageListProps {
  messages: Message[];
  currentUserId: number | undefined;
  highlightedMessageId: number | null;
  playingVideoId: number | null;
  messagesEndRef: RefObject<HTMLDivElement | null>;
  messageRefs: RefObject<Map<number, HTMLDivElement>>;
  onReply: (message: Message) => void;
  onPlayVideo: (id: number | null) => void;
  onZoomImage: (attachment: Attachment) => void;
}

export default function MessageList({
  messages, currentUserId, highlightedMessageId, playingVideoId,
  messagesEndRef, messageRefs, onReply, onPlayVideo, onZoomImage,
}: MessageListProps) {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1 custom-scrollbar">
      {messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-muted-foreground animate-fade-in-up">
          <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-5">
            <MessageSquareIcon className="h-7 w-7 text-muted-foreground/50" />
          </div>
          <h3 className="text-base font-medium text-foreground mb-1">No messages yet</h3>
          <p className="text-sm text-muted-foreground/60">Send a message to start the conversation</p>
        </div>
      ) : (
        messages.map((message, index) => {
          const isOwn = message.senderId === currentUserId;
          const showAvatar = index === 0 || messages[index - 1].senderId !== message.senderId;
          const isLastInGroup = index === messages.length - 1 || messages[index + 1]?.senderId !== message.senderId;

          return (
            <MessageBubble
              key={message.id}
              message={message}
              isOwn={isOwn}
              showAvatar={showAvatar}
              isLastInGroup={isLastInGroup}
              isHighlighted={highlightedMessageId === message.id}
              playingVideoId={playingVideoId}
              onReply={onReply}
              onPlayVideo={onPlayVideo}
              onZoomImage={onZoomImage}
              messageRef={(el) => {
                if (el) messageRefs.current.set(message.id, el);
                else messageRefs.current.delete(message.id);
              }}
            />
          );
        })
      )}
      <div ref={messagesEndRef} />
    </div>
  );
}

