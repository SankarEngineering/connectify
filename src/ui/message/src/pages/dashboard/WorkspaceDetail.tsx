import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { workspaceApi, inviteLinkApi } from '@/services/api';
import type { WorkspaceDetail, InviteLink } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeftIcon, UserPlusIcon, UsersIcon, LinkIcon, TrashIcon, CopyIcon, CheckIcon, MessageSquareIcon } from 'lucide-react';
import { InviteMemberDialog } from '@/components/workspace/InviteMemberDialog';

export default function WorkspaceDetailPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const [workspace, setWorkspace] = useState<WorkspaceDetail | null>(null);
  const [inviteLinks, setInviteLinks] = useState<InviteLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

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

  const getInviteUrl = (token: string) => {
    return `${window.location.origin}/join/${token}`;
  };

  const handleCopyLink = async (token: string) => {
    await navigator.clipboard.writeText(getInviteUrl(token));
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'OWNER': return 'default';
      case 'ADMIN': return 'secondary';
      default: return 'outline';
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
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
      {/* Header */}
      <header className="border-b border-border bg-background/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="text-muted-foreground hover:text-foreground">
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-xl font-bold">{workspace.workspace.name}</h1>
              <p className="text-sm text-muted-foreground">Created by {workspace.workspace.createdByName}</p>
            </div>
          </div>
          <Button onClick={() => navigate(`/workspace/${workspaceId}/chat`)} className="gap-2 w-full sm:w-auto">
            <MessageSquareIcon className="h-4 w-4" />
            Open Chat
          </Button>
        </div>
      </header>

      {/* Main Content */}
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
            <Card className="bg-card/70 border-border">
              <CardHeader>
                <CardTitle>Team Members</CardTitle>
                <CardDescription className="text-muted-foreground">
                  People who have access to this workspace
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {workspace.members.map((member) => (
                    <div key={member.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/40">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-indigo-600 text-primary-foreground">
                            {getInitials(member.userDisplayName)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{member.userDisplayName}</p>
                          <p className="text-sm text-muted-foreground">{member.userEmail}</p>
                        </div>
                      </div>
                      <Badge variant={getRoleBadgeVariant(member.role)}>{member.role}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="invite-links">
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
                            onClick={() => handleDeleteLink(link.id)}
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
