import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { ThreadList } from './ThreadList'
import { MessageList } from './MessageList'
import { MessageInput } from './MessageInput'
import { Button } from '@/components/ui/button'
import { LogOut } from 'lucide-react'

export function ChatApp() {
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)
  const [streamingMessage, setStreamingMessage] = useState<string | null>(null)
  // key is used to force MessageList to re-fetch when streaming ends
  const [messageListKey, setMessageListKey] = useState(0)

  function handleStreamStart() {
    setStreamingMessage('')
  }

  function handleStreamDelta(delta: string) {
    setStreamingMessage((prev) => (prev ?? '') + delta)
  }

  function handleStreamEnd() {
    setStreamingMessage(null)
    setMessageListKey((k) => k + 1)
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className="w-64 shrink-0 flex flex-col">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <span className="font-semibold text-sm">RAG Chat</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => supabase.auth.signOut()}
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
        <ThreadList
          activeThreadId={activeThreadId}
          onSelectThread={setActiveThreadId}
          onNewThread={setActiveThreadId}
        />
      </div>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        {activeThreadId ? (
          <>
            <MessageList
              key={messageListKey}
              threadId={activeThreadId}
              streamingMessage={streamingMessage}
            />
            <MessageInput
              threadId={activeThreadId}
              onStreamStart={handleStreamStart}
              onStreamDelta={handleStreamDelta}
              onStreamEnd={handleStreamEnd}
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <p>Select a chat or create a new one to get started.</p>
          </div>
        )}
      </div>
    </div>
  )
}
