'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { GithubIcon } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Navigate, useNavigate } from 'react-router'

const Auth = () => {
  const { user, login, logout } = useAuth()
  const [isLoading, setIsLoading] = useState(false)

  const backendUrl=import.meta.env.VITE_API_BASE_URL;

  const handleGithubLogin = () => {
  setIsLoading(true);
  
  // Ensure we don't double up on slashes
  const authPath = import.meta.env.VITE_GITHUB_OAUTH_URL

  window.location.href = `http://localhost:9090/oauth2/authorization/github`;
};
const navigate=useNavigate();

  useEffect(() => {
  const checkSession = async () => {
    if (user){
      navigate("/dashboard")
      //naviage to dashboard
    }

    setIsLoading(true);
    try {
      const apiUrl = `${backendUrl.replace(/\/$/, '')}/api/user/me`;
      const res = await fetch(apiUrl, {
        credentials: 'include', // Crucial for cookies/sessions
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        const userData = await res.json();
        login(userData); // Update your AuthContext state
      }
    } catch (err) {
      console.error('Session check failed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  checkSession();
}, [backendUrl, login, user,navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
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
            className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white"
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