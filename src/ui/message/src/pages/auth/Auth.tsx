import { useState } from "react";
import Login from "./components/Login";
import Signup from "./components/Signup";
import VerifyLogin from "./components/VerifyLogin";

export type AuthPage = "login" | "signup" | "verify";

const Auth = () => {
  const [currentPage, setCurrentPage] = useState<AuthPage>("login");
  const [verifyEmail, setVerifyEmail] = useState<string>("");

  const goToLogin = () => setCurrentPage("login");
  const goToSignup = () => setCurrentPage("signup");

  const goToVerify = (email: string) => {
    setVerifyEmail(email);
    setCurrentPage("verify");
  };

  return (
    <div className="min-h-screen w-full bg-white dark:bg-slate-950">
      {currentPage === "login" && (
        <Login setAuthPage={goToSignup} goToVerify={goToVerify} />
      )}
      {currentPage === "signup" && (
        <Signup setAuthPage={goToLogin} onSignupSuccess={goToVerify} />
      )}
      {currentPage === "verify" && (
        <VerifyLogin email={verifyEmail} onBack={goToLogin} />
      )}
    </div>
  );
};

export default Auth;
