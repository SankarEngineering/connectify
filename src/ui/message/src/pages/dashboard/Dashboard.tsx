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
import { PlusIcon, LogOutIcon, UsersIcon, MailIcon, BuildingIcon, MoonIcon, SunIcon, UserIcon } from 'lucide-react';
import { CreateWorkspaceDialog } from '@/components/workspace/CreateWorkspaceDialog';
import { PendingInvites } from '@/components/invite/PendingInvites';

export default function Dashboard() {
  const { user, logout, updatePreferences } = useAuth();
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [pendingInvites, setPendingInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [darkMode, setDarkMode] = useState(user?.preferences?.darkMode ?? false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    // Apply dark mode to document
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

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
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    try {
      const updatedPrefs = await userApi.setDarkMode(newDarkMode);
      updatePreferences(updatedPrefs);
    } catch (error) {
      console.error('Failed to update dark mode:', error);
      // Revert on error
      setDarkMode(!newDarkMode);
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
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BuildingIcon className="h-8 w-8 text-indigo-400" />
            <h1 className="text-xl font-bold text-white">Workspaces</h1>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-3 text-slate-300 hover:text-white">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-indigo-600 text-white text-sm">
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
                    <UserIcon className="h-4 w-4 text-slate-500" />
                    <p className="text-sm font-medium">{user?.displayName || 'User'}</p>
                  </div>
                  {user?.email && (
                    <div className="flex items-center gap-2">
                      <MailIcon className="h-4 w-4 text-slate-500" />
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                  )}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleToggleDarkMode} className="cursor-pointer">
                {darkMode ? (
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
      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="workspaces" className="space-y-6">
          <div className="flex items-center justify-between">
            <TabsList>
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
            <Button onClick={() => setShowCreateDialog(true)} className="gap-2">
              <PlusIcon className="h-4 w-4" />
              Create Workspace
            </Button>
          </div>

          <TabsContent value="workspaces">
            {workspaces.length === 0 ? (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <UsersIcon className="h-12 w-12 text-slate-500 mb-4" />
                  <h3 className="text-lg font-medium text-white mb-2">No workspaces yet</h3>
                  <p className="text-slate-400 mb-4">Create your first workspace to get started</p>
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
                    className="bg-slate-800/50 border-slate-700 hover:border-indigo-500/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/workspace/${workspace.id}`)}
                  >
                    <CardHeader>
                      <CardTitle className="text-white">{workspace.name}</CardTitle>
                      <CardDescription className="text-slate-400">
                        Created by {workspace.createdByName}
                      </CardDescription>
                    </CardHeader>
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
    </div>
  );
}

