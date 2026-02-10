'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { GithubIcon, Loader2, Mail, Lock, User } from 'lucide-react'
import { useAuth } from '@/context/auth'
import { useNavigate, Link } from 'react-router'
import { userApi, authApi, ApiError } from '@/services/api'

type AuthMode = 'login' | 'signup'

const Auth = () => {
  const { user, login, logout } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [mode, setMode] = useState<AuthMode>('login')
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  // Form state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')

  const handleGithubLogin = () => {
    setIsLoading(true);
    // Use relative path so it goes through Vite's proxy (works with ngrok too)
    const backendUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '';
    window.location.href = `${backendUrl}/oauth2/authorization/github`;
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (mode === 'signup') {
        const response = await authApi.signup(email, password, displayName);
        // Redirect to verify email page
        navigate('/verify-email', { state: { email } });
      } else {
        const response = await authApi.login(email, password);
        // Fetch full user data
        const userData = await userApi.getMe();
        login({
          id: userData.user.id,
          email: userData.user.email,
          username: userData.user.username,
          displayName: userData.user.displayName,
          createdAt: userData.user.createdAt,
          profileComplete: userData.user.profileComplete,
          preferences: userData.preferences,
        });
        if (!userData.user.profileComplete) {
          navigate('/setup');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setIsLoading(false);
    }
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
        if (!response.user.profileComplete) {
          navigate("/setup");
        } else {
          navigate("/dashboard");
        }
      } catch (err) {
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
          <CardTitle className="text-3xl font-bold">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </CardTitle>
          <CardDescription>
            {mode === 'login' ? 'Sign in to your account to continue' : 'Sign up to get started'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* GitHub OAuth Button */}
          <Button
            onClick={handleGithubLogin}
            disabled={isLoading}
            size="lg"
            className="w-full"
            variant="outline"
          >
            <GithubIcon className="mr-2 h-5 w-5" />
            Continue with GitHub
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or continue with email</span>
            </div>
          </div>

          {/* Email/Password Form */}
          <form onSubmit={handleEmailAuth} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="John Doe"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {mode === 'login' && (
                  <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  required
                  minLength={8}
                />
              </div>
              {mode === 'signup' && (
                <p className="text-xs text-muted-foreground">Must be at least 8 characters</p>
              )}
            </div>

            {error && (
              <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
                {error}
              </div>
            )}

            <Button type="submit" disabled={isLoading} size="lg" className="w-full">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : (
                mode === 'login' ? 'Sign In' : 'Create Account'
              )}
            </Button>
          </form>

          <div className="text-center text-sm">
            {mode === 'login' ? (
              <>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setError(null); }}
                  className="text-primary hover:underline font-medium"
                >
                  Sign up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(null); }}
                  className="text-primary hover:underline font-medium"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          {user && (
            <div className="mt-4 text-sm text-center">
              <div>Signed in as <strong>{user.email}</strong></div>
              <Button variant="ghost" onClick={() => logout()} className="mt-2">Sign out</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default Auth
