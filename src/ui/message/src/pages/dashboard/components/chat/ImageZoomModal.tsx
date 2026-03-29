import { type Attachment, attachmentApi } from '@/services/api';
import { Button } from '@/components/ui/button';
import { XIcon } from 'lucide-react';

interface ImageZoomModalProps {
  attachment: Attachment;
  onClose: () => void;
}

export default function ImageZoomModal({ attachment, onClose }: ImageZoomModalProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative max-h-[90vh] max-w-[90vw] animate-scale-in">
        <img
          src={attachmentApi.getAttachmentUrl(attachment.id)}
          alt={attachment.fileName}
          className="max-h-[90vh] max-w-[90vw] rounded-xl shadow-2xl"
        />
        <div className="absolute right-3 top-3 flex gap-2">
          <button onClick={onClose} className="h-8 w-8 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors backdrop-blur-sm">
            <XIcon className="h-4 w-4" />
          </button>
        </div>
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
          <Button asChild variant="secondary" size="sm" className="rounded-full shadow-lg text-xs">
            <a href={attachmentApi.getAttachmentUrl(attachment.id)} download={attachment.fileName}>Download</a>
          </Button>
        </div>
      </div>
    </div>
  );
}

