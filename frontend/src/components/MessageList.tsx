import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

interface Props {
  threadId: string
  streamingMessage: string | null
}

const API_URL = import.meta.env.VITE_API_URL as string

export function MessageList({ threadId, streamingMessage }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)

  async function fetchMessages() {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    const res = await fetch(`${API_URL}/chat/threads/${threadId}/messages`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    if (res.ok) {
      setMessages(await res.json())
    }
  }

  useEffect(() => {
    setMessages([])
    fetchMessages()
  }, [threadId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingMessage])

  return (
    <ScrollArea className="flex-1 px-4">
      <div className="py-4 space-y-6 max-w-3xl mx-auto">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} role={msg.role} content={msg.content} />
        ))}
        {streamingMessage !== null && (
          <MessageBubble role="assistant" content={streamingMessage} streaming />
        )}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  )
}

function MessageBubble({
  role,
  content,
  streaming,
}: {
  role: 'user' | 'assistant'
  content: string
  streaming?: boolean
}) {
  const isUser = role === 'user'

  return (
    <div className={cn('flex gap-3', isUser && 'flex-row-reverse')}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className="text-xs">
          {isUser ? 'U' : 'AI'}
        </AvatarFallback>
      </Avatar>
      <div
        className={cn(
          'max-w-[80%] rounded-lg px-4 py-2 text-sm',
          isUser
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-foreground'
        )}
      >
        <p className="whitespace-pre-wrap leading-relaxed">
          {content}
          {streaming && <span className="animate-pulse">▋</span>}
        </p>
      </div>
    </div>
  )
}
