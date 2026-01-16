import { useState } from "react";
import { orgApi } from "@/api/apiConfig";
import { useTheme } from "@/context/ThemeContext";
import Icon from "@/assets/icons";

interface CreateUserForm {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
}

export default function AdminView() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [form, setForm] = useState<CreateUserForm>({
    email: "",
    firstName: "",
    lastName: "",
    password: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.firstName || !form.lastName || !form.password) {
      setMessage({ type: "error", text: "All fields are required" });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      await orgApi.addOrgUser({
        addUserRequest: {
          email: form.email,
          firstName: form.firstName,
          lastName: form.lastName,
          password: form.password,
        },
      });
      setMessage({ type: "success", text: "User created successfully!" });
      setForm({ email: "", firstName: "", lastName: "", password: "" });
    } catch (error) {
      console.error("Failed to create user:", error);
      setMessage({ type: "error", text: "Failed to create user. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = `w-full px-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
    isDark
      ? "bg-slate-800/70 border border-slate-700 text-white placeholder-slate-500"
      : "bg-slate-100 border border-slate-200 text-slate-900 placeholder-slate-400"
  }`;

  return (
    <>
      <div className={`h-14 px-6 flex items-center border-b shrink-0 ${isDark ? "border-slate-800/50" : "border-slate-200"}`}>
        <h2 className="theme-text-primary font-semibold">Admin Panel</h2>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
        <div className="max-w-xl">
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <Icon name="user-add" className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold theme-text-primary">Create New User</h3>
                <p className="text-sm theme-text-muted">Add a new member to your organization</p>
              </div>
            </div>
          </div>

          {message && (
            <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 ${
              message.type === "success" 
                ? "bg-emerald-500/20 border border-emerald-500/30" 
                : "bg-red-500/20 border border-red-500/30"
            }`}>
              <Icon
                name={message.type === "success" ? "check-circle" : "error-circle"}
                className={`w-5 h-5 shrink-0 ${message.type === "success" ? "text-emerald-400" : "text-red-400"}`}
                strokeWidth={2}
              />
              <span className={message.type === "success" ? "text-emerald-300" : "text-red-300"}>
                {message.text}
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-medium theme-text-secondary mb-2">
                  First Name
                </label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                  placeholder="John"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="lastName" className="block text-sm font-medium theme-text-secondary mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                  placeholder="Doe"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium theme-text-secondary mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="john.doe@company.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium theme-text-secondary mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
                    isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Icon name={showPassword ? "eye-off" : "eye"} className="w-5 h-5" />
                </button>
              </div>
              <p className="mt-2 text-xs theme-text-muted">
                User will receive credentials via email
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`
                w-full py-3 rounded-xl font-semibold text-white
                transition-all duration-200
                ${isSubmitting
                  ? "bg-indigo-500/50 cursor-not-allowed"
                  : "bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 active:scale-[0.98]"
                }
              `}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <Icon name="spinner" className="h-5 w-5" />
                  Creating User...
                </span>
              ) : (
                "Create User"
              )}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
