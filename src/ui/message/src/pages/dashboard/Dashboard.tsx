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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center text-foreground">
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-background/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BuildingIcon className="h-8 w-8 text-indigo-500" />
            <div>
              <h1 className="text-xl font-bold">Workspaces</h1>
              <p className="text-xs text-muted-foreground">Manage teams and invitations</p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-3 text-muted-foreground hover:text-foreground">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-indigo-600 text-primary-foreground text-sm">
                    {getInitials(user?.displayName)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline">{user?.displayName || 'User'}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <div className="flex items-center gap-2">
                    <UserIcon className="h-4 w-4 text-muted-foreground" />
                    <p className="text-sm font-medium">{user?.displayName || 'User'}</p>
                  </div>
                  {user?.email && (
                    <div className="flex items-center gap-2">
                      <MailIcon className="h-4 w-4 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  )}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleToggleDarkMode} className="cursor-pointer">
                {isDark ? (
                  <>
                    <SunIcon className="h-4 w-4 mr-2" />
                    Light Mode
                  </>
                ) : (
                  <>
                    <MoonIcon className="h-4 w-4 mr-2" />
                    Dark Mode
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-500 focus:text-red-500">
                <LogOutIcon className="h-4 w-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Tabs defaultValue="workspaces" className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="workspaces" className="gap-2">
                <UsersIcon className="h-4 w-4" />
                Workspaces
                {workspaces.length > 0 && (
                  <Badge variant="secondary" className="ml-1">{workspaces.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="invites" className="gap-2">
                <MailIcon className="h-4 w-4" />
                Invites
                {pendingInvites.length > 0 && (
                  <Badge variant="warning" className="ml-1">{pendingInvites.length}</Badge>
                )}
              </TabsTrigger>
            </TabsList>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="outline"
                onClick={() => setShowJoinDialog(true)}
                className="gap-2 flex-1 sm:flex-none"
              >
                <LinkIcon className="h-4 w-4" />
                Join Workspace
              </Button>
              <Button onClick={() => setShowCreateDialog(true)} className="gap-2 flex-1 sm:flex-none">
                <PlusIcon className="h-4 w-4" />
                Create Workspace
              </Button>
            </div>
          </div>

          <TabsContent value="workspaces">
            {workspaces.length === 0 ? (
              <Card className="bg-card/70 border-border">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <UsersIcon className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No workspaces yet</h3>
                  <p className="text-muted-foreground mb-4">Create your first workspace to get started</p>
                  <Button onClick={() => setShowCreateDialog(true)}>
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Create Workspace
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {workspaces.map((workspace) => (
                  <Card
                    key={workspace.id}
                    className="bg-card/70 border-border hover:border-indigo-500/40 transition-all group"
                  >
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2">
                        <div className="h-10 w-10 rounded-lg bg-indigo-600 flex items-center justify-center text-primary-foreground font-bold">
                          {workspace.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="truncate">{workspace.name}</span>
                      </CardTitle>
                      <CardDescription className="text-muted-foreground">
                        Created by {workspace.createdByName}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex gap-2">
                        <Button
                          onClick={() => navigate(`/workspace/${workspace.id}/chat`)}
                          className="flex-1 gap-2 bg-indigo-600 hover:bg-indigo-700"
                        >
                          <MessageSquareIcon className="h-4 w-4" />
                          Open Chat
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => navigate(`/workspace/${workspace.id}`)}
                          className="border-border text-muted-foreground hover:text-foreground hover:bg-accent"
                        >
                          <SettingsIcon className="h-4 w-4" />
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
