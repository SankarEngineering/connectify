import { BrowserRouter, Navigate, Route, Routes } from "react-router"

import AuthGuard, { GuestGuard } from "@/components/AuthGuard.tsx"
import { ChannelPlaceholder, ChannelView } from "@/components/chat/ChannelView.tsx"
import { AuthPage } from "@/pages/AuthPage.tsx"
import { WorkspaceGate } from "@/pages/WorkspaceGate.tsx"
import { WorkspaceLayout } from "@/pages/WorkspaceLayout.tsx"

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestGuard />}>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
        </Route>

        <Route element={<AuthGuard />}>
          <Route path="/" element={<WorkspaceGate />} />
          <Route path="/w/:workspaceId" element={<WorkspaceLayout />}>
            <Route index element={<ChannelPlaceholder />} />
            <Route path="c/:channelId" element={<ChannelView />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
