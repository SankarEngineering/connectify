import { type Message, type MessageStatus, type Attachment, attachmentApi } from '@/services/api';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ReplyIcon, CheckIcon, CheckCheckIcon, FileIcon, PlayIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getInitials, formatTime, formatFileSize, truncateText } from './chat-utils';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
  isLastInGroup: boolean;
  isHighlighted: boolean;
  playingVideoId: number | null;
  onReply: (message: Message) => void;
  onPlayVideo: (id: number | null) => void;
  onZoomImage: (attachment: Attachment) => void;
  messageRef: (el: HTMLDivElement | null) => void;
}

function renderMessageStatus(status: MessageStatus) {
  switch (status) {
    case 'SENT': return <CheckIcon className="h-3 w-3 text-muted-foreground" />;
    case 'DELIVERED': return <CheckCheckIcon className="h-3 w-3 text-muted-foreground" />;
    case 'READ': return <CheckCheckIcon className="h-3 w-3 text-blue-400" />;
    default: return null;
  }
}

export default function MessageBubble({
  message, isOwn, showAvatar, isLastInGroup, isHighlighted,
  playingVideoId, onReply, onPlayVideo, onZoomImage, messageRef,
}: MessageBubbleProps) {
  return (
    <div
      ref={messageRef}
      className={cn(
        "flex gap-2.5 group transition-all duration-300",
        isOwn ? "flex-row-reverse" : "",
        showAvatar ? "mt-4" : "mt-0.5",
        isHighlighted && "ring-1 ring-indigo-500/50 ring-offset-4 ring-offset-background rounded-2xl bg-indigo-500/5"
      )}
    >
      <div className="w-8 flex-shrink-0">
        {showAvatar && (
          <Avatar className="h-8 w-8">
            <AvatarFallback className={cn("text-[11px] font-medium", isOwn ? "bg-gradient-to-br from-indigo-500 to-indigo-600 text-white" : "bg-muted text-muted-foreground")}>
              {getInitials(message.senderName)}
            </AvatarFallback>
          </Avatar>
        )}
      </div>
      <div className={cn("max-w-[65%]", isOwn ? "text-right" : "")}>
        {showAvatar && (
          <div className={cn("flex items-center gap-2 mb-1 px-1", isOwn ? "justify-end" : "")}>
            {!isOwn && <span className="text-[12px] font-semibold text-foreground/80">{message.senderName}</span>}
            <span className="text-[11px] text-muted-foreground/50">{formatTime(message.sentAt)}</span>
          </div>
        )}
        <div className="relative inline-block">
          <div className={cn(
            "px-3.5 py-2 text-[13.5px] leading-relaxed",
            isOwn ? "bg-indigo-500 text-white" : "bg-muted/80 text-foreground",
            isOwn ? (isLastInGroup ? "rounded-2xl rounded-br-md" : "rounded-2xl") : (isLastInGroup ? "rounded-2xl rounded-bl-md" : "rounded-2xl"),
          )}>
            {message.replyToContent && (
              <div className={cn("text-[11px] border-l-2 pl-2 mb-2 cursor-pointer transition-opacity hover:opacity-100", isOwn ? "border-white/40 text-white/70" : "border-indigo-400/50 text-muted-foreground")}>
                <span className="text-[10px] uppercase tracking-wider font-medium">Reply</span>
                <p className="mt-0.5">{truncateText(message.replyToContent, 50)}</p>
              </div>
            )}
            {message.content && message.content !== '📎 Attachment' && <p className="whitespace-pre-wrap">{message.content}</p>}
            {message.attachments && message.attachments.length > 0 && (
              <div className="mt-1.5 space-y-1.5">
                {message.attachments.map((attachment) => (
                  <AttachmentRenderer key={attachment.id} attachment={attachment} isOwn={isOwn} playingVideoId={playingVideoId} onPlayVideo={onPlayVideo} onZoomImage={onZoomImage} />
                ))}
              </div>
            )}
          </div>
          <button onClick={() => onReply(message)} className={cn("absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all p-1.5 rounded-full bg-background border border-border/50 shadow-sm hover:bg-muted", isOwn ? "-left-8" : "-right-8")} aria-label={`Reply to ${message.senderName}`} title="Reply">
            <ReplyIcon className="h-3 w-3 text-muted-foreground" />
          </button>
          {isOwn && message.status && isLastInGroup && (
            <span className="inline-flex ml-1 mt-0.5">{renderMessageStatus(message.status)}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function AttachmentRenderer({ attachment, isOwn, playingVideoId, onPlayVideo, onZoomImage }: {
  attachment: Attachment; isOwn: boolean; playingVideoId: number | null;
  onPlayVideo: (id: number | null) => void; onZoomImage: (attachment: Attachment) => void;
}) {
  if (attachment.isImage) {
    return (
      <div className="rounded-xl overflow-hidden">
        <button type="button" onClick={() => onZoomImage(attachment)} className="block" aria-label={`Open ${attachment.fileName}`}>
          <img src={attachmentApi.getAttachmentUrl(attachment.id)} alt={attachment.fileName} className="max-w-xs max-h-48 rounded-lg cursor-pointer hover:brightness-90 transition-all" />
        </button>
      </div>
    );
  }
  if (attachment.isVideo) {
    return (
      <div className="rounded-xl overflow-hidden">
        {playingVideoId === attachment.id ? (
          <video src={attachmentApi.getAttachmentUrl(attachment.id)} controls autoPlay className="max-w-xs max-h-48 rounded-lg" onEnded={() => onPlayVideo(null)} />
        ) : (
          <div className="relative cursor-pointer max-w-xs" onClick={() => onPlayVideo(attachment.id)}>
            {attachment.thumbnailUrl ? (
              <img src={attachmentApi.getThumbnailUrl(attachment.id)} alt={attachment.fileName} className="max-w-xs max-h-48 rounded-lg object-cover" />
            ) : (
              <div className="w-64 h-36 bg-black/20 rounded-lg flex items-center justify-center"><FileIcon className="h-10 w-10 text-muted-foreground/50" /></div>
            )}
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition-colors rounded-lg">
              <div className="h-12 w-12 rounded-full bg-white/90 flex items-center justify-center hover:scale-105 transition-transform shadow-lg">
                <PlayIcon className="h-5 w-5 text-slate-900 ml-0.5" fill="currentColor" />
              </div>
            </div>
            <div className="absolute bottom-2 left-2 text-[11px] text-white bg-black/50 px-2 py-0.5 rounded-md backdrop-blur-sm">{attachment.fileName}</div>
          </div>
        )}
      </div>
    );
  }
  if (attachment.isAudio) {
    return (
      <div className={cn("rounded-xl overflow-hidden flex items-center gap-2 p-2 rounded-lg", isOwn ? "bg-indigo-600/50" : "bg-muted")}>
        <audio src={attachmentApi.getAttachmentUrl(attachment.id)} controls className="max-w-xs h-8" />
        <span className="text-[11px] opacity-60">{attachment.fileName}</span>
      </div>
    );
  }
  return (
    <div className="rounded-xl overflow-hidden">
      <a href={attachmentApi.getAttachmentUrl(attachment.id)} target="_blank" rel="noopener noreferrer" className={cn("flex items-center gap-2.5 p-2.5 rounded-lg transition-colors", isOwn ? "bg-indigo-600/30 hover:bg-indigo-600/40" : "bg-muted hover:bg-muted/80")}>
        <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0", isOwn ? "bg-white/20" : "bg-indigo-500/10")}>
          <FileIcon className={cn("h-4 w-4", isOwn ? "text-white/80" : "text-indigo-400")} />
        </div>
        <div className="flex-1 min-w-0 text-left">
          <span className="text-[12px] font-medium truncate block">{attachment.fileName}</span>
          <span className="text-[10px] opacity-50">{formatFileSize(attachment.sizeBytes)}</span>
        </div>
      </a>
    </div>
  );
}

