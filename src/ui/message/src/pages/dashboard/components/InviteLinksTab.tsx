import { useState } from 'react';
import type { InviteLink } from '@/services/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrashIcon, CopyIcon, CheckIcon } from 'lucide-react';

interface InviteLinksTabProps {
  inviteLinks: InviteLink[];
  onDeleteLink: (linkId: number) => void;
}

function getRoleBadgeVariant(role: string) {
  switch (role) {
    case 'OWNER': return 'default';
    case 'ADMIN': return 'secondary';
    default: return 'outline';
  }
}

function getInviteUrl(token: string) {
  return `${window.location.origin}/join/${token}`;
}

export function InviteLinksTab({ inviteLinks, onDeleteLink }: InviteLinksTabProps) {
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const handleCopyLink = async (token: string) => {
    await navigator.clipboard.writeText(getInviteUrl(token));
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  return (
    <Card className="bg-card/70 border-border">
      <CardHeader>
        <CardTitle>Invite Links</CardTitle>
        <CardDescription className="text-muted-foreground">
          Shareable links to invite people to this workspace
        </CardDescription>
      </CardHeader>
      <CardContent>
        {inviteLinks.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">No invite links created yet</p>
        ) : (
          <div className="space-y-3">
            {inviteLinks.map((link) => (
              <div key={link.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/40">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={getRoleBadgeVariant(link.role)}>{link.role}</Badge>
                    {!link.isActive && <Badge variant="destructive">Inactive</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {getInviteUrl(link.token)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Uses: {link.useCount}{link.maxUses ? `/${link.maxUses}` : ''}
                    {link.expiresAt && ` • Expires ${new Date(link.expiresAt).toLocaleDateString()}`}
                    {' • '}Created by {link.createdByName}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyLink(link.token)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {copiedToken === link.token ? (
                      <CheckIcon className="h-4 w-4 text-green-400" />
                    ) : (
                      <CopyIcon className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDeleteLink(link.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

