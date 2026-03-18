import { useEffect, useState } from 'react';
import { useAuth } from '@/context/auth';
import { useNavigate } from 'react-router';
import { workspaceApi, inviteApi, userApi, type Workspace, type Invite } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PlusIcon, LogOutIcon, UsersIcon, MailIcon, BuildingIcon, MoonIcon, SunIcon, UserIcon, MessageSquareIcon, SettingsIcon, LinkIcon } from 'lucide-react';
import { CreateWorkspaceDialog } from '@/components/workspace/CreateWorkspaceDialog';
import { JoinWorkspaceDialog } from '@/components/workspace/JoinWorkspaceDialog';
import { PendingInvites } from '@/components/invite/PendingInvites';
import { useTheme } from '@/context/theme';

export default function Dashboard() {
  const { user, logout, updatePreferences } = useAuth();
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [pendingInvites, setPendingInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [workspacesRes, invitesRes] = await Promise.all([
        workspaceApi.list(),
        inviteApi.getPendingInvites(),
      ]);
      setWorkspaces(workspacesRes.workspaces);
      setPendingInvites(invitesRes.pendingInvites);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleToggleDarkMode = async () => {
    const nextTheme = isDark ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      const updatedPrefs = await userApi.setDarkMode(nextTheme === 'dark');
      updatePreferences(updatedPrefs);
    } catch (error) {
      console.error('Failed to update dark mode:', error);
      // Revert on error
      setTheme(isDark ? 'dark' : 'light');
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const handleWorkspaceCreated = (workspace: Workspace) => {
    setWorkspaces([...workspaces, workspace]);
    setShowCreateDialog(false);
  };

  const handleInviteAccepted = () => {
    loadData(); // Reload to get updated workspaces
  };

  const handleInviteRejected = (inviteId: number) => {
    setPendingInvites(pendingInvites.filter(i => i.id !== inviteId));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-foreground">
        <div className="flex flex-col items-center gap-4 animate-fade-in">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <BuildingIcon className="h-5 w-5 text-indigo-400 animate-pulse" />
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="h-3 w-28 skeleton rounded-full" />
            <div className="h-2 w-16 skeleton rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Subtle background accent */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-500/[0.03] via-transparent to-transparent pointer-events-none" />

      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 glass sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-sm">
              <BuildingIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight">Workspaces</h1>
              <p className="text-[11px] text-muted-foreground/50">Manage teams and invitations</p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="flex items-center gap-2.5 text-muted-foreground hover:text-foreground rounded-xl h-9 px-2">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white text-[11px] font-medium">
                    {getInitials(user?.displayName)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline text-[13px] font-medium">{user?.displayName || 'User'}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-xl p-1.5">
              <DropdownMenuLabel className="font-normal px-2">
                <div className="flex flex-col gap-0.5">
                  <p className="text-[13px] font-medium">{user?.displayName || 'User'}</p>
                  {user?.email && (
                    <p className="text-[11px] text-muted-foreground/50">{user.email}</p>
                  )}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleToggleDarkMode} className="cursor-pointer rounded-lg gap-2 text-[13px]">
                {isDark ? (
                  <>
                    <SunIcon className="h-4 w-4" />
                    Light Mode
                  </>
                ) : (
                  <>
                    <MoonIcon className="h-4 w-4" />
                    Dark Mode
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-400 focus:text-red-400 rounded-lg gap-2 text-[13px]">
                <LogOutIcon className="h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 relative">
        <Tabs defaultValue="workspaces" className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <TabsList className="w-full sm:w-auto rounded-xl">
              <TabsTrigger value="workspaces" className="gap-2 rounded-lg text-[13px]">
                <UsersIcon className="h-3.5 w-3.5" />
                Workspaces
                {workspaces.length > 0 && (
                  <span className="h-[18px] min-w-[18px] px-1 flex items-center justify-center text-[10px] font-semibold bg-indigo-500/10 text-indigo-400 rounded-full ml-0.5">{workspaces.length}</span>
                )}
              </TabsTrigger>
              <TabsTrigger value="invites" className="gap-2 rounded-lg text-[13px]">
                <MailIcon className="h-3.5 w-3.5" />
                Invites
                {pendingInvites.length > 0 && (
                  <span className="h-[18px] min-w-[18px] px-1 flex items-center justify-center text-[10px] font-semibold bg-amber-500/20 text-amber-400 rounded-full ml-0.5">{pendingInvites.length}</span>
                )}
              </TabsTrigger>
            </TabsList>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowJoinDialog(true)}
                className="gap-2 flex-1 sm:flex-none rounded-xl text-[13px] h-9 border-border/50"
              >
                <LinkIcon className="h-3.5 w-3.5" />
                Join
              </Button>
              <Button
                size="sm"
                onClick={() => setShowCreateDialog(true)}
                className="gap-2 flex-1 sm:flex-none rounded-xl text-[13px] h-9 bg-indigo-500 hover:bg-indigo-600"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Create
              </Button>
            </div>
          </div>

          <TabsContent value="workspaces" className="animate-fade-in-up">
            {workspaces.length === 0 ? (
              <Card className="bg-card/50 border-border/50 rounded-2xl">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <div className="h-16 w-16 rounded-2xl bg-muted/30 flex items-center justify-center mb-5">
                    <UsersIcon className="h-7 w-7 text-muted-foreground/40" />
                  </div>
                  <h3 className="text-base font-semibold mb-1.5">No workspaces yet</h3>
                  <p className="text-sm text-muted-foreground/60 mb-6">Create your first workspace to get started</p>
                  <Button onClick={() => setShowCreateDialog(true)} className="rounded-xl bg-indigo-500 hover:bg-indigo-600 text-[13px]">
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Create Workspace
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {workspaces.map((workspace) => (
                  <Card
                    key={workspace.id}
                    className="bg-card/50 border-border/50 hover:border-indigo-500/30 transition-all group rounded-2xl hover:shadow-lg hover:shadow-indigo-500/5"
                  >
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white font-semibold shadow-sm">
                          {workspace.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="truncate block text-[15px] font-semibold tracking-tight">{workspace.name}</span>
                          <span className="text-[11px] text-muted-foreground/50 font-normal">by {workspace.createdByName}</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex gap-2">
                        <Button
                          onClick={() => navigate(`/workspace/${workspace.id}/chat`)}
                          size="sm"
                          className="flex-1 gap-2 bg-indigo-500 hover:bg-indigo-600 rounded-xl text-[13px] h-9"
                        >
                          <MessageSquareIcon className="h-3.5 w-3.5" />
                          Open Chat
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => navigate(`/workspace/${workspace.id}`)}
                          className="border-border/50 text-muted-foreground/60 hover:text-foreground hover:bg-muted/30 rounded-xl h-9 w-9"
                        >
                          <SettingsIcon className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="invites">
            <PendingInvites
              invites={pendingInvites}
              onAccepted={handleInviteAccepted}
              onRejected={handleInviteRejected}
            />
          </TabsContent>
        </Tabs>
      </main>

      <CreateWorkspaceDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onCreated={handleWorkspaceCreated}
      />

      <JoinWorkspaceDialog
        open={showJoinDialog}
        onOpenChange={setShowJoinDialog}
        onJoined={loadData}
      />
    </div>
  );
}
