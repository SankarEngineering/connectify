'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CheckCircleIcon, XCircleIcon, Loader2Icon, UserIcon } from 'lucide-react'
import { useAuth } from '@/context/auth'
import { useNavigate } from 'react-router'
import { userApi } from '@/services/api'

const Setup = () => {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [isChecking, setIsChecking] = useState(false)
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Redirect if user already has a username
  useEffect(() => {
    if (user?.profileComplete) {
      navigate('/dashboard')
    }
  }, [user, navigate])

  // Debounced username availability check
  useEffect(() => {
    if (!username || username.length < 3) {
      setIsAvailable(null)
      return
    }

    // Validate format
    if (!/^[a-zA-Z0-9_]{3,50}$/.test(username)) {
      setIsAvailable(false)
      return
    }

    const timer = setTimeout(async () => {
      setIsChecking(true)
      try {
        const result = await userApi.checkUsernameAvailability(username)
        setIsAvailable(result.available)
      } catch (err) {
        console.error('Failed to check username:', err)
      } finally {
        setIsChecking(false)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [username])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAvailable || isSubmitting) return

    setIsSubmitting(true)
    setError(null)

    try {
      const updatedUser = await userApi.setUsername(username)
      updateUser({
        username: updatedUser.username,
        profileComplete: updatedUser.profileComplete,
      })
      navigate('/dashboard')
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to set username'
      setError(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusIcon = () => {
    if (isChecking) {
      return <Loader2Icon className="h-5 w-5 animate-spin text-muted-foreground" />
    }
    if (isAvailable === true) {
      return <CheckCircleIcon className="h-5 w-5 text-green-500" />
    }
    if (isAvailable === false) {
      return <XCircleIcon className="h-5 w-5 text-red-500" />
    }
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4 text-foreground">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center mb-2">
            <UserIcon className="h-6 w-6 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-bold">Choose Your Username</CardTitle>
          <CardDescription>
            Pick a unique username for your account. This will be your identifier across workspaces.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <div className="relative">
                <Input
                  id="username"
                  type="text"
                  placeholder="your_username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  className="pr-10"
                  autoFocus
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {getStatusIcon()}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                3-50 characters. Letters, numbers, and underscores only.
              </p>
              {isAvailable === false && username.length >= 3 && (
                <p className="text-xs text-red-500">
                  {!/^[a-zA-Z0-9_]{3,50}$/.test(username)
                    ? 'Invalid format. Use only letters, numbers, and underscores.'
                    : 'This username is already taken.'}
                </p>
              )}
            </div>

            {error && (
              <p className="text-sm text-red-500 text-center">{error}</p>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={!isAvailable || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                  Setting up...
                </>
              ) : (
                'Continue'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default Setup
