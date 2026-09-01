import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react"
import { useState } from "react"

export function SignupForm() {
  const [showPassword, setShowPassword] = useState(false)
  return (
    <div className="max- w-full text-white">
      {/* Username */}

      <div className="mt-8">
        <label className="mb-2 block text-sm font-medium">Display Name</label>

        <div className="flex h-12 items-center rounded-lg border border-slate-700 px-4 sm:h-14">
          <input
            className="flex-1 bg-transparent text-sm outline-none sm:text-base"
            defaultValue=""
          />
        </div>
      </div>

      <div className="mt-8">
        <label className="mb-2 block text-sm font-medium">Username</label>

        <div className="flex h-12 items-center rounded-lg border border-slate-700 px-4 sm:h-14">
          <UserRound className="mr-3 size-5 text-slate-400 sm:size-6" />

          <input
            className="flex-1 bg-transparent text-sm outline-none sm:text-base"
            defaultValue=""
          />
        </div>
      </div>

      <div className="mt-8">
        <label className="mb-2 block text-sm font-medium">Email</label>

        <div className="flex h-12 items-center rounded-lg border border-slate-700 px-4 sm:h-14">
          <Mail className="mr-3 size-5 text-slate-400 sm:size-6" />

          <input
            className="flex-1 bg-transparent text-sm outline-none sm:text-base"
            defaultValue=""
          />
        </div>
      </div>

      {/* Password */}
      <div className="mt-6">
        <label className="mb-2 block text-sm font-medium">Password</label>

        <div className="flex h-12 items-center rounded-lg border border-slate-700 px-4 sm:h-14">
          <LockKeyhole className="mr-3 size-5 text-slate-400 sm:size-6" />

          <input
            type={showPassword ? "text" : "password"}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none sm:text-base"
          />
          {showPassword ? (
            <Eye
              onClick={() => setShowPassword(false)}
              className="size-5 sm:size-6"
            />
          ) : (
            <EyeOff
              onClick={() => setShowPassword(true)}
              className="size-5 sm:size-6"
            />
          )}
        </div>
      </div>

      {/* Remember */}

      {/* Sign up */}
      <button className="mt-5 flex h-12 w-full items-center rounded-lg bg-indigo-600 text-sm font-medium hover:bg-indigo-500 sm:h-14 sm:text-base">
        <span className="flex-1">Sign Up</span>

        <ArrowRight className="mr-4 size-5 sm:size-6" />
      </button>

      {/* Divider */}
      <div className="my-7 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-800" />

        <span className="text-xs text-slate-400 sm:text-sm">
          or continue with
        </span>

        <div className="h-px flex-1 bg-slate-800" />
      </div>

      {/* Social */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <button className="flex h-12 items-center justify-center gap-2 rounded-lg border border-slate-800 text-xs sm:text-sm">
          Google
        </button>

        <button className="flex h-12 items-center justify-center gap-2 rounded-lg border border-slate-800 text-xs sm:text-sm">
          Microsoft
        </button>

        <button className="flex h-12 items-center justify-center gap-2 rounded-lg border border-slate-800 text-xs sm:text-sm">
          SSO
        </button>
      </div>
    </div>
  )
}
