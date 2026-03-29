'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { GithubIcon, Loader2, Mail, Lock, User, MessageSquareIcon } from 'lucide-react'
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
    <div className="min-h-screen bg-background flex items-center justify-center p-4 text-foreground">
      {/* Subtle background pattern */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-500/5 via-transparent to-transparent" />

      <Card className="w-full max-w-sm shadow-xl border-border/50 relative animate-fade-in-up">
        <CardHeader className="space-y-3 text-center pb-2">
          {/* Logo */}
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center mx-auto shadow-sm mb-1">
            <MessageSquareIcon className="h-5 w-5 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </CardTitle>
          <CardDescription className="text-[13px] text-muted-foreground/60">
            {mode === 'login' ? 'Sign in to continue to your workspace' : 'Get started with your account'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-2">
          {/* GitHub OAuth Button */}
          <Button
            onClick={handleGithubLogin}
            disabled={isLoading}
            className="w-full h-10 rounded-xl text-[13px]"
            variant="outline"
          >
            <GithubIcon className="mr-2 h-4 w-4" />
            Continue with GitHub
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/50" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-widest">
              <span className="bg-card px-3 text-muted-foreground/40 font-medium">or</span>
            </div>
          </div>

          {/* Email/Password Form */}
          <form onSubmit={handleEmailAuth} className="space-y-3.5">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <Label htmlFor="displayName" className="text-[12px] font-medium text-muted-foreground/70">Display Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/40" />
                  <Input
                    id="displayName"
                    type="text"
                    placeholder="John Doe"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="pl-10 h-10 rounded-xl bg-muted/30 border-0 text-[13px] placeholder:text-muted-foreground/30 focus-visible:ring-1 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-0"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-[12px] font-medium text-muted-foreground/70">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/40" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-10 rounded-xl bg-muted/30 border-0 text-[13px] placeholder:text-muted-foreground/30 focus-visible:ring-1 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-0"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-[12px] font-medium text-muted-foreground/70">Password</Label>
                {mode === 'login' && (
                  <Link to="/forgot-password" className="text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/40" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-10 rounded-xl bg-muted/30 border-0 text-[13px] placeholder:text-muted-foreground/30 focus-visible:ring-1 focus-visible:ring-indigo-500/30 focus-visible:ring-offset-0"
                  required
                  minLength={8}
                />
              </div>
              {mode === 'signup' && (
                <p className="text-[11px] text-muted-foreground/40">Must be at least 8 characters</p>
              )}
            </div>

            {error && (
              <div className="text-[12px] text-destructive bg-destructive/10 px-3 py-2.5 rounded-xl">
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 rounded-xl text-[13px] font-medium bg-indigo-500 hover:bg-indigo-600 text-white transition-colors"
            >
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

          <div className="text-center text-[12px] text-muted-foreground/50">
            {mode === 'login' ? (
              <>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setError(null); }}
                  className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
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
                  className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          {user && (
            <div className="mt-3 text-[12px] text-center text-muted-foreground/60">
              <div>Signed in as <strong className="text-foreground">{user.email}</strong></div>
              <Button variant="ghost" size="sm" onClick={() => logout()} className="mt-1 text-[12px]">Sign out</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default Auth
