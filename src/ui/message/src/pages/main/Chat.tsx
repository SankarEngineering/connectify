import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { tokenStorage } from "@/api/apiConfig";
import { UserProvider } from "@/context/UserContext";
import Icon from "@/assets/icons";
import { IconSidebar, MainSidebar, ChatArea } from "./components";
import type { NavItem, NavItemId, Channel, DirectMessage } from "./types";
import { BASE_PATH } from "@/generated/runtime";

const navItems: NavItem[] = [
  { id: "chat", label: "Chat", icon: <Icon name="chat" className="w-6 h-6" /> },
  { id: "settings", label: "Settings", icon: <Icon name="settings" className="w-6 h-6" /> },
  { id: "profile", label: "Profile", icon: <Icon name="profile" className="w-6 h-6" /> },
  { id: "logout", label: "Logout", icon: <Icon name="logout" className="w-6 h-6" /> },
];

const mockChannels: Channel[] = [
  { id: "general", name: "general", type: "text" },
  { id: "random", name: "random", type: "text", unread: 3 },
  { id: "announcements", name: "announcements", type: "text" },
  { id: "voice-chat", name: "voice-chat", type: "voice" },
];

const mockDMs: DirectMessage[] = [
  { id: "john", name: "John Doe", status: "online", lastMessage: "Hey, how are you?" },
  { id: "jane", name: "Jane Smith", status: "away", lastMessage: "See you tomorrow!" },
  { id: "bob", name: "Bob Wilson", status: "offline" },
  { id: "alice", name: "Alice Brown", status: "dnd", lastMessage: "Working on the project" },
];

export default function Chat() {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState<NavItemId>("chat");
  const [selectedChannel, setSelectedChannel] = useState<string | null>("general");
  const [selectedDM, setSelectedDM] = useState<string | null>(null);
  const [settingsTab, setSettingsTab] = useState("account");

  const handleNavClick = (id: string) => {
    if (id === "logout") {
      tokenStorage.clearTokens();
      navigate("/auth", { replace: true });
      return;
    }
    setActiveNav(id as NavItemId);
    if (id === "chat") {
      if (!selectedChannel && !selectedDM) {
        setSelectedChannel("general");
      }
    }
  };

  const handleChannelSelect = (id: string) => {
    setSelectedChannel(id);
    setSelectedDM(null);
  };

  const handleDMSelect = (id: string) => {
    setSelectedDM(id);
    setSelectedChannel(null);
  };

  const connectToWebSocket = async () => {
    // Ensure we have a valid access token before connecting
    let token = tokenStorage.getAccessToken();
    
    // If token is expired or missing, try to refresh it
    if (!token || tokenStorage.isTokenExpired()) {
      const refreshToken = tokenStorage.getRefreshToken();
      if (refreshToken) {
        try {
          const { tokenApi } = await import("@/api/apiConfig");
          const response = await tokenApi.refreshToken({ token: refreshToken });
          if (response.authToken) {
            tokenStorage.setTokens(
              response.authToken,
              response.refreshToken || refreshToken,
              response.expiresAt
            );
            token = response.authToken;
          } else {
            console.error("Failed to refresh token for WebSocket");
            tokenStorage.clearTokens();
            navigate("/auth", { replace: true });
            return;
          }
        } catch (error) {
          console.error("Error refreshing token for WebSocket:", error);
          tokenStorage.clearTokens();
          navigate("/auth", { replace: true });
          return;
        }
      } else {
        console.error("No refresh token available for WebSocket");
        tokenStorage.clearTokens();
        navigate("/auth", { replace: true });
        return;
      }
    }
    
    if (!token) {
      console.error("No access token available for WebSocket");
      navigate("/auth", { replace: true });
      return;
    }
    
    const socket = new WebSocket(BASE_PATH.replace(/^http/, "ws") + "/ws/chat?token=" + token);
    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };
    socket.onclose = () => {
      console.log("WebSocket connection closed");
      // Only reconnect if we still have valid tokens
      if (tokenStorage.getAccessToken() || tokenStorage.getRefreshToken()) {
        setTimeout(connectToWebSocket, 2000); // Reconnect after 2 seconds
      }
    };
  };
  
  useEffect(() => {
    connectToWebSocket();
  }, []);

  return (
    <UserProvider>
      <div className="h-screen w-full theme-bg-primary flex overflow-hidden transition-colors duration-200">
        <IconSidebar
          items={navItems}
          activeItem={activeNav}
          onItemClick={handleNavClick}
        />
        <MainSidebar
          activeView={activeNav}
          channels={mockChannels}
          directMessages={mockDMs}
          selectedChannel={selectedChannel}
          selectedDM={selectedDM}
          onChannelSelect={handleChannelSelect}
          onDMSelect={handleDMSelect}
          settingsTab={settingsTab}
          onSettingsTabChange={setSettingsTab}
        />
        <ChatArea
          activeView={activeNav}
          selectedChannel={selectedChannel}
          selectedDM={selectedDM}
          settingsTab={settingsTab}
        />
      </div>
    </UserProvider>
  );
}
