import { type RefObject } from 'react';
import { type Message } from '@/services/api';
import { Input } from '@/components/ui/input';
import { ReplyIcon, XIcon, PaperclipIcon, FileIcon, SendIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { truncateText } from './chat-utils';

interface MessageInputProps {
  newMessage: string;
  onMessageChange: (value: string) => void;
  onSend: () => void;
  sendingMessage: boolean;
  uploadingFiles: boolean;
  replyingTo: Message | null;
  onCancelReply: () => void;
  selectedFiles: File[];
  onRemoveFile: (index: number) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export default function MessageInput({
  newMessage, onMessageChange, onSend, sendingMessage, uploadingFiles,
  replyingTo, onCancelReply, selectedFiles, onRemoveFile, fileInputRef, onFileSelect,
}: MessageInputProps) {
  return (
    <div className="bg-background/80 glass">
      {replyingTo && (
        <div className="px-4 pt-3 pb-0 animate-fade-in">
          <div className="flex items-center gap-3 bg-indigo-500/5 rounded-xl px-3 py-2.5 border-l-[3px] border-indigo-500">
            <ReplyIcon className="h-3.5 w-3.5 text-indigo-400 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="text-[11px] text-indigo-400 font-semibold">{replyingTo.senderName}</span>
              <p className="text-[12px] text-muted-foreground truncate leading-tight mt-0.5">{truncateText(replyingTo.content, 100)}</p>
            </div>
            <button onClick={onCancelReply} className="p-1 hover:bg-muted rounded-lg transition-colors flex-shrink-0" aria-label="Cancel reply">
              <XIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </div>
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="px-4 pt-3 pb-0 animate-fade-in">
          <div className="flex flex-wrap gap-2 bg-muted/30 rounded-xl p-2.5">
            {selectedFiles.map((file, index) => (
              <div key={index} className="relative group">
                {file.type.startsWith('image/') ? (
                  <div className="relative">
                    <img src={URL.createObjectURL(file)} alt={file.name} className="h-16 w-16 object-cover rounded-lg" />
                    <button type="button" onClick={() => onRemoveFile(index)} className="absolute -top-1.5 -right-1.5 bg-destructive rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm" aria-label={`Remove ${file.name}`}>
                      <XIcon className="h-3 w-3 text-white" />
                    </button>
                  </div>
                ) : (
                  <div className="relative flex items-center gap-2 bg-muted rounded-lg px-2.5 py-1.5">
                    <FileIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] text-foreground max-w-[100px] truncate">{file.name}</span>
                    <button type="button" onClick={() => onRemoveFile(index)} className="text-muted-foreground hover:text-destructive transition-colors" aria-label={`Remove ${file.name}`}>
                      <XIcon className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); onSend(); }} className="flex items-center gap-2 p-3">
        <input type="file" ref={fileInputRef} onChange={onFileSelect} multiple accept="image/*,video/*,audio/*,.pdf,.doc,.docx" className="hidden" />
        <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploadingFiles} className="p-2 rounded-xl text-muted-foreground/60 hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-50">
          <PaperclipIcon className="h-[18px] w-[18px]" />
        </button>
        <Input
          value={newMessage}
          onChange={(e) => onMessageChange(e.target.value)}
          placeholder={replyingTo ? "Type your reply..." : selectedFiles.length > 0 ? "Add a caption..." : "Type a message..."}
          className="flex-1 h-10 bg-muted/40 border-0 rounded-xl text-[13.5px] text-foreground placeholder:text-muted-foreground/40 focus-visible:ring-1 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-0"
        />
        <button
          type="submit"
          disabled={(!newMessage.trim() && selectedFiles.length === 0) || sendingMessage || uploadingFiles}
          className={cn(
            "p-2.5 rounded-xl transition-all",
            (!newMessage.trim() && selectedFiles.length === 0) ? "text-muted-foreground/30" : "bg-indigo-500 text-white hover:bg-indigo-600 shadow-sm"
          )}
        >
          {uploadingFiles ? (
            <div className="h-[18px] w-[18px] border-2 border-current border-t-transparent rounded-full animate-spin" />
          ) : (
            <SendIcon className="h-[18px] w-[18px]" />
          )}
        </button>
      </form>
    </div>
  );
}

