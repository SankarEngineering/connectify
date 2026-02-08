import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { inviteLinkApi } from "../../services/api";
import type { InviteLinkInfo } from "../../services/api";
import { useAuth } from "../../context/auth";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";

export default function JoinWorkspace() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [linkInfo, setLinkInfo] = useState<InviteLinkInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("Invalid invite link");
      setLoading(false);
      return;
    }

    inviteLinkApi.getInfo(token)
      .then((info) => {
        setLinkInfo(info);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Invalid or expired invite link");
        setLoading(false);
      });
  }, [token]);

  const handleJoin = async () => {
    if (!token) return;
    setJoining(true);
    setError(null);

    try {
      const result = await inviteLinkApi.join(token);
      navigate(`/workspace/${result.workspaceId}`);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Failed to join workspace";
      setError(errorMessage);
      setJoining(false);
    }
  };

  const handleLogin = () => {
    // Store the token in sessionStorage so we can redirect back after login
    if (token) {
      sessionStorage.setItem("pendingInviteToken", token);
    }
    window.location.href = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:9090'}/oauth2/authorization/github`;
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center text-foreground">
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Join Workspace</CardTitle>
          {linkInfo && (
            <CardDescription>
              You've been invited to join <strong>{linkInfo.workspaceName}</strong> as a{" "}
              <span className="capitalize">{linkInfo.role.toLowerCase()}</span>
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-5">
          {error && (
            <div className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          {linkInfo && !linkInfo.isValid && (
            <div className="rounded-md border border-yellow-500/20 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-700 dark:text-yellow-300">
              This invite link is no longer valid. It may have expired or reached its maximum uses.
            </div>
          )}

          {linkInfo && linkInfo.isValid && (
            <>
              {user ? (
                <Button onClick={handleJoin} disabled={joining} className="w-full" size="lg">
                  {joining ? "Joining..." : `Join ${linkInfo.workspaceName}`}
                </Button>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground text-center">
                    Please sign in to join this workspace
                  </p>
                  <Button onClick={handleLogin} className="w-full" size="lg">
                    Sign in with GitHub
                  </Button>
                </div>
              )}
            </>
          )}

          <Button variant="outline" onClick={() => navigate("/")} className="w-full">
            Go to Home
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
