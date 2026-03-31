import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { MessageSquare, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Thread {
  id: string
  title: string
  created_at: string
}

interface Props {
  activeThreadId: string | null
  onSelectThread: (id: string) => void
  onNewThread: (id: string) => void
}

const API_URL = import.meta.env.VITE_API_URL as string

export function ThreadList({ activeThreadId, onSelectThread, onNewThread }: Props) {
  const [threads, setThreads] = useState<Thread[]>([])
  const [loading, setLoading] = useState(false)

  async function fetchThreads() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    const res = await fetch(`${API_URL}/chat/threads`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    if (res.ok) {
      setThreads(await res.json())
    }
  }

  useEffect(() => {
    fetchThreads()
  }, [])

  async function handleNewThread() {
    setLoading(true)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    const res = await fetch(`${API_URL}/chat/threads`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    if (res.ok) {
      const thread = await res.json()
      setThreads((prev) => [thread, ...prev])
      onNewThread(thread.id)
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col h-full border-r border-border">
      <div className="p-4 border-b border-border">
        <Button
          onClick={handleNewThread}
          disabled={loading}
          className="w-full"
          variant="outline"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Chat
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {threads.map((thread) => (
            <button
              key={thread.id}
              onClick={() => onSelectThread(thread.id)}
              className={cn(
                'w-full text-left flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors',
                activeThreadId === thread.id
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
              )}
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span className="truncate">{thread.title}</span>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}
