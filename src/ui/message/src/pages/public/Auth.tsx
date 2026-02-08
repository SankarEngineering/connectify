'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { GithubIcon } from 'lucide-react'
import { useAuth } from '@/context/auth'
import { useNavigate } from 'react-router'
import { userApi } from '@/services/api'

const Auth = () => {
  const { user, login, logout } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()

  const handleGithubLogin = () => {
    setIsLoading(true);
    const backendUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:9090';
    window.location.href = `${backendUrl}/oauth2/authorization/github`;
  };

  useEffect(() => {
    const checkSession = async () => {
      if (user) {
        navigate("/dashboard");
        return;
      }

      setIsLoading(true);
      try {
        const response = await userApi.getMe();
        // Transform the response to match our User type
        const userData = {
          id: response.user.id,
          email: response.user.email,
          username: response.user.username,
          displayName: response.user.displayName,
          createdAt: response.user.createdAt,
          profileComplete: response.user.profileComplete,
          preferences: response.preferences,
        };
        login(userData);
        // If profile is not complete (no username), redirect to setup page
        if (!response.user.profileComplete) {
          navigate("/setup");
        } else {
          navigate("/dashboard");
        }
      } catch (err) {
        // User not logged in, stay on auth page
        console.log('No active session');
      } finally {
        setIsLoading(false);
      }
    };

    checkSession();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4 text-foreground">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-3xl font-bold">Welcome Back</CardTitle>
          <CardDescription>Sign in to your account to continue</CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* GitHub OAuth Button */}
          <Button
            onClick={handleGithubLogin}
            disabled={isLoading}
            className="w-full h-11 bg-primary hover:bg-primary/90 text-primary-foreground"
            variant="default"
          >
            <GithubIcon className="mr-2 h-5 w-5" />
            {isLoading ? 'Redirecting...' : 'Continue with GitHub'}
          </Button>
          {user ? (
            <div className="mt-4 text-sm">
              <div>Signed in as <strong>{user.email}</strong></div>
              <Button variant="ghost" onClick={() => logout()} className="mt-2">Sign out</Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

export default Auth
