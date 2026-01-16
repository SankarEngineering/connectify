import { useState } from "react";
import appLogo from "@/assets/app.svg";
import HideIcon from "@/assets/hide-eye.svg";
import ShowIcon from "@/assets/show-eye.svg";
import { loginClasses } from "../class";
import type { UserCreationRequest, UserCreationResponse } from "../../../generated";
import { userManagementApi } from "../../../api/apiConfig";
import Alert from "../../../components/Alert";

interface SignupProps {
  setAuthPage: () => void;
  onSignupSuccess: (email: string) => void;
}

function Signup({ setAuthPage, onSignupSuccess }: SignupProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [password,setPassword] = useState("");
  const [confirmPassword,setConfirmPassword] = useState("");
  const [firstName,setFirstName] = useState("");
  const [lastName,setLastName] = useState("");
  const [email,setEmail] = useState("");
  const [showErrorAlert, setShowErrorAlert] = useState(false);


  const [errorMessage,setErrorMessage] = useState("Password must be at least 8 characters and match the confirmation.");


  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const setCurrentPassword = (passwordStr: string) => {
    setPassword(passwordStr);
    if(passwordStr === confirmPassword && passwordStr.length >=8){
        setErrorMessage("");
    }
  };

   const setCurrentConfirmPassword = (passwordStr: string) => {
    setConfirmPassword(passwordStr);
    if(passwordStr === password && passwordStr.length >=8){
        setErrorMessage("");
    }
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };


  const signupUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const signupRequest: UserCreationRequest = {
        firstName: firstName,
        lastName: lastName,
        email: email,
        password: password
      };
      const response: UserCreationResponse = await userManagementApi.signup({ userCreationRequest: signupRequest });
      console.log("Signup successful:", response);
      onSignupSuccess(email);
    } catch (error) {
      console.error("Signup failed:", error);
      setShowErrorAlert(true);
    }
  };

  

  return (
    <div>
      {showErrorAlert && <Alert message="Signup failed. Please try again." type="error" />}
      <div className={loginClasses.container}>
        <div className={loginClasses.headerWrapper}>
          <img alt="Connectify" src={appLogo} className={loginClasses.logo} />
          <h2 className={loginClasses.title}>Sign in to your account</h2>
        </div>

        <div className={loginClasses.formWrapper}>
          <form onSubmit={signupUser} className={loginClasses.form}>
            <div className={loginClasses.formGroup}>
              <label htmlFor="email" className={loginClasses.label}>
                First Name
              </label>
              <input
                id="first-name"
                name="first-name"
                type="text"
                required
                value={firstName}
                onChange={(e)=>setFirstName(e.target.value)}
                autoComplete="first-name"
                className={loginClasses.input}
              />
            </div>
            <div className={loginClasses.formGroup}>
              <label htmlFor="last-name" className={loginClasses.label}>
                Last Name
              </label>
              <input
                id="last-name"
                name="last-name"
                type="text"
                value={lastName}
                onChange={(e)=>setLastName(e.target.value)}
                required
                autoComplete="last-name"
                className={loginClasses.input}
              />
            </div>
            <div className={loginClasses.formGroup}>
              <label htmlFor="email" className={loginClasses.label}>
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e)=>setEmail(e.target.value)}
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
                  autoComplete="current-password"
                  className={loginClasses.passwordInput}
                  placeholder="Password must be greater than 8 letters"
                  value={password}
                  onChange={(e)=>setCurrentPassword(e.target.value)}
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
              <p className="text-sm text-red-500">{errorMessage}</p>

              <div className={loginClasses.labelWrapper}>
                <label htmlFor="password" className={loginClasses.label}>
                  Confirm Password
                </label>
              </div>
              <div className={loginClasses.passwordContainer}>
                <input
                  id="confirm-password"
                  name="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Password must be greater than 8 letters"
                  className={loginClasses.passwordInput}
                  value={confirmPassword}
                  onChange={(e)=>setCurrentConfirmPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={toggleConfirmPasswordVisibility}
                  className={loginClasses.passwordToggle}
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <img src={ShowIcon} alt="Show password" />
                  ) : (
                    <img src={HideIcon} alt="Hide password" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={confirmPassword !== password || password.length < 8}
              className={loginClasses.button}
            >
              Create Account
            </button>
          </form>

          <p className={loginClasses.footer}>
            Already a member?{" "}
            <a  className={loginClasses.footerLink} onClick={setAuthPage}>
              Login
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Signup;
