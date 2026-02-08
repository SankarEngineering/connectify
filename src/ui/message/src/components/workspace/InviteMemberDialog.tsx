import { useState } from 'react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { inviteLinkApi } from '@/services/api';
import type { InviteLink } from '@/services/api';
import { CopyIcon, CheckIcon, LinkIcon } from 'lucide-react';

interface InviteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: number;
  workspaceName: string;
  onInviteLinkCreated: (link: InviteLink) => void;
}

export function InviteMemberDialog({
  open,
  onOpenChange,
  workspaceId,
  workspaceName,
  onInviteLinkCreated,
}: InviteMemberDialogProps) {
  const [role, setRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER');
  const [maxUses, setMaxUses] = useState<string>('');
  const [expiresInDays, setExpiresInDays] = useState<string>('7');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedLink, setGeneratedLink] = useState<InviteLink | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerateLink = async () => {
    try {
      setLoading(true);
      setError(null);
      const link = await inviteLinkApi.create(
        workspaceId,
        role,
        maxUses ? parseInt(maxUses) : undefined,
        expiresInDays ? parseInt(expiresInDays) : undefined
      );
      setGeneratedLink(link);
      onInviteLinkCreated(link);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate invite link';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getInviteUrl = (token: string) => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/join/${token}`;
  };

  const handleCopy = async () => {
    if (generatedLink) {
      await navigator.clipboard.writeText(getInviteUrl(generatedLink.token));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setRole('MEMBER');
      setMaxUses('');
      setExpiresInDays('7');
      setError(null);
      setGeneratedLink(null);
      setCopied(false);
    }
    onOpenChange(open);
  };

  const handleCreateAnother = () => {
    setGeneratedLink(null);
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="bg-card border-border">
        <DialogHeader>
          <DialogTitle>Generate Invite Link</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Create a shareable link to invite people to <strong>{workspaceName}</strong>
          </DialogDescription>
        </DialogHeader>

        {generatedLink ? (
          <div className="py-4 space-y-4">
            <div className="p-4 bg-muted/40 rounded-lg space-y-3">
              <div className="flex items-center gap-2 text-green-400">
                <LinkIcon className="h-4 w-4" />
                <span className="text-sm font-medium">Invite link generated!</span>
              </div>
              <div className="flex gap-2">
                <Input
                  value={getInviteUrl(generatedLink.token)}
                  readOnly
                  className="bg-background border-input text-foreground text-sm"
                />
                <Button onClick={handleCopy} variant="secondary" size="icon">
                  {copied ? <CheckIcon className="h-4 w-4 text-green-400" /> : <CopyIcon className="h-4 w-4" />}
                </Button>
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Role: <span className="text-foreground">{generatedLink.role}</span></p>
                {generatedLink.maxUses && (
                  <p>Max uses: <span className="text-foreground">{generatedLink.maxUses}</span></p>
                )}
                {generatedLink.expiresAt && (
                  <p>Expires: <span className="text-foreground">{new Date(generatedLink.expiresAt).toLocaleDateString()}</span></p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={handleCreateAnother} className="text-muted-foreground hover:text-foreground">
                Create Another
              </Button>
              <Button onClick={() => handleOpenChange(false)}>Done</Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label className="text-foreground">Role</Label>
              <Select value={role} onValueChange={(v: string) => setRole(v as 'MEMBER' | 'ADMIN')}>
                <SelectTrigger className="bg-background border-input text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border">
                  <SelectItem value="MEMBER">Member</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-foreground">Max Uses (optional)</Label>
                <Input
                  type="number"
                  min="1"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  placeholder="Unlimited"
                  className="bg-background border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-foreground">Expires In (days)</Label>
                <Input
                  type="number"
                  min="1"
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(e.target.value)}
                  placeholder="Never"
                  className="bg-background border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleOpenChange(false)}
                disabled={loading}
                className="text-muted-foreground hover:text-foreground"
              >
                Cancel
              </Button>
              <Button onClick={handleGenerateLink} disabled={loading}>
                {loading ? 'Generating...' : 'Generate Link'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
