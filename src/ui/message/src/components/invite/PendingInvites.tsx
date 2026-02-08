import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { inviteApi, type Invite } from '@/services/api';
import { CheckIcon, XIcon, MailIcon, BuildingIcon } from 'lucide-react';

interface PendingInvitesProps {
  invites: Invite[];
  onAccepted: () => void;
  onRejected: (inviteId: number) => void;
}

export function PendingInvites({ invites, onAccepted, onRejected }: PendingInvitesProps) {
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const handleAccept = async (inviteId: number) => {
    try {
      setLoadingId(inviteId);
      await inviteApi.accept(inviteId);
      onAccepted();
    } catch (error) {
      console.error('Failed to accept invite:', error);
    } finally {
      setLoadingId(null);
    }
  };

  const handleReject = async (inviteId: number) => {
    try {
      setLoadingId(inviteId);
      await inviteApi.reject(inviteId);
      onRejected(inviteId);
    } catch (error) {
      console.error('Failed to reject invite:', error);
    } finally {
      setLoadingId(null);
    }
  };

  if (invites.length === 0) {
    return (
      <Card className="bg-card/70 border-border">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <MailIcon className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">No pending invites</h3>
          <p className="text-muted-foreground">You don't have any workspace invitations</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card/70 border-border">
      <CardHeader>
        <CardTitle>Pending Invitations</CardTitle>
        <CardDescription className="text-muted-foreground">
          You've been invited to join these workspaces
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {invites.map((invite) => (
            <div
              key={invite.id}
              className="flex items-center justify-between p-4 rounded-lg bg-muted/40 border border-border"
            >
              <div className="flex items-center gap-4">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-indigo-600 text-primary-foreground text-lg">
                    <BuildingIcon className="h-6 w-6" />
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-lg">{invite.workspaceName}</p>
                  <p className="text-sm text-muted-foreground">
                    Invited by {invite.invitedByName}
                  </p>
                  {invite.expiresAt && (
                    <p className="text-xs text-muted-foreground">
                      Expires {new Date(invite.expiresAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleReject(invite.id)}
                  disabled={loadingId === invite.id}
                  className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                >
                  <XIcon className="h-4 w-4 mr-1" />
                  Decline
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleAccept(invite.id)}
                  disabled={loadingId === invite.id}
                  className="bg-green-600 hover:bg-green-500"
                >
                  <CheckIcon className="h-4 w-4 mr-1" />
                  {loadingId === invite.id ? 'Joining...' : 'Accept'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
