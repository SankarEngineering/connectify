import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { userManagementApi } from "@/api/apiConfig";
import {
  WorkspaceChooser,
  CreateWorkspace,
  JoinWorkspace,
  EnterWorkspaceUrl,
  LoadingScreen,
} from "./components";

type WorkspaceView = "chooser" | "create" | "join" | "url";

const Workspace = () => {
  const navigate = useNavigate();
  const [currentView, setCurrentView] = useState<WorkspaceView>("chooser");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user already has an organization
  useEffect(() => {
    const checkUserOrganization = async () => {
      try {
        const userInfo = await userManagementApi.userInfo();
        
        // If user has an orgId, redirect to chat
        if (userInfo.orgId) {
          navigate("/chat", { replace: true });
          return;
        }
        
        // User has no organization, show workspace chooser
        setIsLoading(false);
      } catch (err) {
        console.error("Failed to fetch user info:", err);
        setError("Failed to load user information. Please try again.");
        setIsLoading(false);
      }
    };

    checkUserOrganization();
  }, [navigate]);

  const handleNavigate = (view: WorkspaceView) => {
    setCurrentView(view);
  };

  const handleBack = () => {
    setCurrentView("chooser");
  };

  // Show loading screen while checking user's organization
  if (isLoading) {
    return <LoadingScreen />;
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex flex-col items-center justify-center px-6">
        <div className="text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-red-500/20 flex items-center justify-center mb-6">
            <svg
              className="w-8 h-8 text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Something went wrong
          </h2>
          <p className="text-slate-400 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-xl font-semibold text-white
              bg-gradient-to-r from-indigo-500 to-purple-600
              hover:from-indigo-600 hover:to-purple-700
              transition-all duration-200"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Render based on current view
  switch (currentView) {
    case "create":
      return <CreateWorkspace onBack={handleBack} />;
    case "join":
      return <JoinWorkspace onBack={handleBack} />;
    case "url":
      return <EnterWorkspaceUrl onBack={handleBack} />;
    default:
      return <WorkspaceChooser onNavigate={handleNavigate} />;
  }
};

export default Workspace;
