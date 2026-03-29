import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { useChatState } from './components/chat/useChatState';
import ChatSidebar from './components/chat/ChatSidebar';
import ChatHeader from './components/chat/ChatHeader';
import MessageList from './components/chat/MessageList';
import MessageInput from './components/chat/MessageInput';
import SearchModal from './components/chat/SearchModal';
import ImageZoomModal from './components/chat/ImageZoomModal';
import LoadingState from './components/chat/LoadingState';
import ErrorState from './components/chat/ErrorState';
import EmptyState from './components/chat/EmptyState';

export default function Chat() {
  const state = useChatState();

  if (state.loading) return <LoadingState />;
  if (state.error) return <ErrorState error={state.error} />;

  return (
    <SidebarProvider>
      <ChatSidebar
        workspace={state.workspace}
        allWorkspaces={state.allWorkspaces}
        members={state.members}
        recentChats={state.recentChats}
        selectedChannel={state.selectedChannel}
        user={state.user}
        workspaceId={state.workspaceId}
        onSelectChannel={state.handleSelectChannel}
        onStartDM={state.handleStartDM}
        onNavigate={state.navigate}
      />
      <SidebarInset>
        {!state.selectedChannel ? (
          <EmptyState onOpenSearch={state.openSearch} />
        ) : (
          <div className="flex flex-col h-screen">
            <ChatHeader
              channel={state.selectedChannel}
              wsConnected={state.wsConnected}
              soundEnabled={state.soundEnabled}
              onToggleSound={() => state.setSoundEnabled(!state.soundEnabled)}
              onOpenSearch={state.openSearch}
            />
            <MessageList
              messages={state.messages}
              currentUserId={state.user?.id}
              highlightedMessageId={state.highlightedMessageId}
              playingVideoId={state.playingVideoId}
              messagesEndRef={state.messagesEndRef}
              messageRefs={state.messageRefs}
              onReply={state.setReplyingTo}
              onPlayVideo={state.setPlayingVideoId}
              onZoomImage={state.setZoomedImage}
            />
            <MessageInput
              newMessage={state.newMessage}
              onMessageChange={state.setNewMessage}
              onSend={state.handleSendMessage}
              sendingMessage={state.sendingMessage}
              uploadingFiles={state.uploadingFiles}
              replyingTo={state.replyingTo}
              onCancelReply={() => state.setReplyingTo(null)}
              selectedFiles={state.selectedFiles}
              onRemoveFile={state.removeSelectedFile}
              fileInputRef={state.fileInputRef}
              onFileSelect={state.handleFileSelect}
            />
          </div>
        )}

        {state.searchOpen && (
          <SearchModal
            searchQuery={state.searchQuery}
            onSearchQueryChange={state.setSearchQuery}
            searchResults={state.searchResults}
            searchLoading={state.searchLoading}
            searchTotalCount={state.searchTotalCount}
            searchInputRef={state.searchInputRef}
            onResultClick={state.handleSearchResultClick}
            onClose={() => state.setSearchOpen(false)}
          />
        )}

        {state.zoomedImage && (
          <ImageZoomModal
            attachment={state.zoomedImage}
            onClose={() => state.setZoomedImage(null)}
          />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}

