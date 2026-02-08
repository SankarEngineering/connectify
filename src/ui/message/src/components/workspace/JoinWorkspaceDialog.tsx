import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { inviteLinkApi } from '@/services/api';
import { LinkIcon, Loader2Icon } from 'lucide-react';

interface JoinWorkspaceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onJoined: () => void;
}

export function JoinWorkspaceDialog({ open, onOpenChange, onJoined }: JoinWorkspaceDialogProps) {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const extractToken = (input: string): string => {
    // Handle full URL like http://localhost:5173/join/abc123
    const urlMatch = input.match(/\/join\/([a-zA-Z0-9_-]+)/);
    if (urlMatch) {
      return urlMatch[1];
    }
    // Otherwise treat as raw token
    return input.trim();
  };

  const handleJoin = async () => {
    const extractedToken = extractToken(token);
    if (!extractedToken) {
      setError('Please enter an invite token or link');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const result = await inviteLinkApi.join(extractedToken);
      onJoined();
      onOpenChange(false);
      setToken('');
      // Navigate to the workspace chat
      navigate(`/workspace/${result.workspaceId}/chat`);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to join workspace';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) {
      setToken('');
      setError(null);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LinkIcon className="h-5 w-5 text-indigo-500" />
            Join Workspace
          </DialogTitle>
          <DialogDescription>
            Enter an invite token or paste the full invite link to join a workspace.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="token">Invite Token or Link</Label>
            <Input
              id="token"
              placeholder="e.g., abc123 or http://localhost:5173/join/abc123"
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !loading) {
                  handleJoin();
                }
              }}
              disabled={loading}
            />
          </div>

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleJoin}
            disabled={loading || !token.trim()}
            className="gap-2"
          >
            {loading && <Loader2Icon className="h-4 w-4 animate-spin" />}
            Join Workspace
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

