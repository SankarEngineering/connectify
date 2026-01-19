import { useState } from "react";
import appLogo from "@/assets/app.svg";
import HideIcon from "@/assets/hide-eye.svg";
import ShowIcon from "@/assets/show-eye.svg";
import { loginClasses } from "../class";
import { userManagementApi, tokenStorage } from "../../../api/apiConfig";
import type { UserLoginRequest, UserLoginResponse } from "../../../generated";
import { useNavigate } from "react-router";

interface LoginProps {
  setAuthPage: () => void;
  goToVerify: (email: string) => void;
}

const UNVERIFIED_ACCOUNT_CODE = '12003';

export default function Login({ setAuthPage, goToVerify }: LoginProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const loginUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const loginRequest: UserLoginRequest = {
        email: email,
        password: password
      };
      const response: UserLoginResponse = await userManagementApi.login({ userLoginRequest: loginRequest });
      
      if (response.authToken && response.refreshToken) {
        tokenStorage.setTokens(
          response.authToken,
          response.refreshToken,
          response.expiresAt
        );
        navigate("/workspace");
      }
    } catch (err: unknown) {
      console.error("Login failed:", err);
      
      try {
        if (err && typeof err === "object" && "response" in err) {
          const response = (err as { response: Response }).response;
          const errorData = await response.json();
          
          if (errorData.code === UNVERIFIED_ACCOUNT_CODE) {
            goToVerify(email);
            return;
          }
          
          setError(errorData.message || "Login failed. Please try again.");
        } else {
          setError("Login failed. Please check your credentials.");
        }
      } catch {
        setError("Login failed. Please check your credentials.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className={loginClasses.container}>
        <div className={loginClasses.headerWrapper}>
          <img alt="Connectify" src={appLogo} className={loginClasses.logo} />
          <h2 className={loginClasses.title}>Sign in to your account</h2>
        </div>

        <div className={loginClasses.formWrapper}>
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={loginUser} className={loginClasses.form}>
            <div className={loginClasses.formGroup}>
              <label htmlFor="email" className={loginClasses.label}>
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className={loginClasses.input}
              />
            </div>

            <div className={loginClasses.formGroup}>
              <div className={loginClasses.labelWrapper}>
                <label htmlFor="password" className={loginClasses.label}>
                  Password
                </label>
              </div>
              <div className={loginClasses.passwordContainer}>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className={loginClasses.passwordInput}
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className={loginClasses.passwordToggle}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <img src={ShowIcon} alt="Show password" />
                  ) : (
                    <img src={HideIcon} alt="Hide password" />
                  )}
                </button>
              </div>
              <a href="#" className={loginClasses.forgotLink}>
                Forgot password?
              </a>
            </div>

            <button 
              type="submit" 
              className={loginClasses.button}
              disabled={isLoading}
            >
              {isLoading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className={loginClasses.footer}>
            Not a member?{" "}
            <a
              href="#"
              className={loginClasses.footerLink}
              onClick={setAuthPage}
            >
              Sign up now
            </a>
          </p>
        </div>
      </div>
    </>
  );
}
