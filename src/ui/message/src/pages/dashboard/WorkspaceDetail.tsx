import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { workspaceApi, inviteLinkApi } from '@/services/api';
import type { WorkspaceDetail, InviteLink } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UserPlusIcon, UsersIcon, LinkIcon } from 'lucide-react';
import { InviteMemberDialog } from '@/components/workspace/InviteMemberDialog';
import { WorkspaceDetailHeader } from './components/WorkspaceDetailHeader';
import { MembersTab } from './components/MembersTab';
import { InviteLinksTab } from './components/InviteLinksTab';

export default function WorkspaceDetailPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [workspace, setWorkspace] = useState<WorkspaceDetail | null>(null);
  const [inviteLinks, setInviteLinks] = useState<InviteLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteDialog, setShowInviteDialog] = useState(false);

  useEffect(() => {
    if (workspaceId) {
      loadWorkspace();
    }
  }, [workspaceId]);

  const loadWorkspace = async () => {
    try {
      setLoading(true);
      const [workspaceData, linksData] = await Promise.all([
        workspaceApi.get(Number(workspaceId)),
        inviteLinkApi.getWorkspaceLinks(Number(workspaceId)),
      ]);
      setWorkspace(workspaceData);
      setInviteLinks(linksData.inviteLinks);
    } catch (error) {
      console.error('Failed to load workspace:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInviteLinkCreated = (link: InviteLink) => {
    setInviteLinks([...inviteLinks, link]);
  };

  const handleDeleteLink = async (linkId: number) => {
    try {
      await inviteLinkApi.delete(linkId);
      setInviteLinks(inviteLinks.filter(l => l.id !== linkId));
    } catch (error) {
      console.error('Failed to delete invite link:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center text-foreground">
        <div>Loading...</div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center text-foreground">
        <div>Workspace not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 text-foreground">
      <WorkspaceDetailHeader
        workspaceId={workspaceId!}
        workspaceName={workspace.workspace.name}
        createdByName={workspace.workspace.createdByName}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Tabs defaultValue="members" className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="members" className="gap-2">
                <UsersIcon className="h-4 w-4" />
                Members
                <Badge variant="secondary" className="ml-1">{workspace.members.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="invite-links" className="gap-2">
                <LinkIcon className="h-4 w-4" />
                Invite Links
                <Badge variant="secondary" className="ml-1">
                  {inviteLinks.filter(l => l.isActive).length}
                </Badge>
              </TabsTrigger>
            </TabsList>
            <Button onClick={() => setShowInviteDialog(true)} className="gap-2 w-full sm:w-auto">
              <UserPlusIcon className="h-4 w-4" />
              Generate Invite Link
            </Button>
          </div>

          <TabsContent value="members">
            <MembersTab members={workspace.members} />
          </TabsContent>

          <TabsContent value="invite-links">
            <InviteLinksTab inviteLinks={inviteLinks} onDeleteLink={handleDeleteLink} />
          </TabsContent>
        </Tabs>
      </main>

      <InviteMemberDialog
        open={showInviteDialog}
        onOpenChange={setShowInviteDialog}
        workspaceId={Number(workspaceId)}
        workspaceName={workspace.workspace.name}
        onInviteLinkCreated={handleInviteLinkCreated}
      />
    </div>
  );
}
