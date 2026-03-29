import { type MessageStatus } from '@/services/api';

// Pleasant notification sound - soft chime (proper WAV format)
export const NOTIFICATION_SOUND_URL = 'data:audio/wav;base64,UklGRl9vT19teleQAHj9XQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhO29teleQAHj9' +
  'UklGRpQFAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YXAFAACAf4B/gH+Af4B/gH+Af4CA' +
  'gYKDhIWGh4iJiouMjY6PkJGSk5SVlpeYmZqbnJ2en6ChoqOkpaanqKmqq6ytrq+wsbKztLW2t7i5uru8' +
  'vb6/wMHCw8TFxsfIycrLzM3Oz9DR0tPU1dbX2Nna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4' +
  '+fr7/P3+/v7+/v7+/v79/fz8+/v6+fn49/b19PPy8fDv7u3s6+rp6Ofm5eTj4uHg397d3Nva2djX1tXU' +
  '09LR0M/OzczLysnIx8bFxMPCwcC/vr28u7q5uLe2tbSzsrGwr66trKuqqainpqWko6KhoJ+enZybmpmY' +
  'l5aVlJOSkZCPjo2Mi4qJiIeGhYSDgoGAgH9+fXx7enl4d3Z1dHNycXBvbm1sa2ppaGdmZWRjYmFgX15d' +
  'XFtaWVhXVlVUU1JRUE9OTUxLSklIR0ZFRENBQEBAPz4+PT08PDs7Ozo6OTk5ODg4Nzc3NzY2NjY2NTU1' +
  'NTU1NTU1NTU1NjY2NjY3Nzc3ODg4OTk5Ojo6Ozs8PD09Pj4/P0BAQUFCQkNDRERFRkZHR0hISUpKS0tM' +
  'TE1OTk9PUFFRU1NUVFVWVldYWFlaWltcXF1eXl9gYGFiYmNkZGVmZmdoaGlqamtsbG1ubm9wcHFycnN0' +
  'dHV2dnd4eHl6ent8fH1+fn+AgIGBgoODhIWFhoeHiImJiouLjI2Njo+PkJGRkpOTlJWVlpeXmJmZmpub' +
  'nJ2dnp+foKChoaKjo6SlpaanqKipqqqqq6ytra6vsLCxsrOztLS1tre3uLm5uru8vL2+vr/AwMHCwsPE' +
  'xcXGx8fIycnKy8vMzc3Oz8/Q0dHS0tPU1NXW1tfY2Nna2tvb3N3d3t/f4OHh4uPj5OXl5ubn6Ojp6err' +
  '7Ozt7u7v8PDx8vLz9PT19vb3+Pj5+vr7/Pz9/v7//wAA';

export const getInitials = (name?: string) => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

export const formatTime = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

export const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

