import { useState, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { SendHorizontal } from 'lucide-react'

interface Props {
  threadId: string
  onStreamStart: () => void
  onStreamDelta: (delta: string) => void
  onStreamEnd: () => void
}

const API_URL = import.meta.env.VITE_API_URL as string

export function MessageInput({ threadId, onStreamStart, onStreamDelta, onStreamEnd }: Props) {
  const [content, setContent] = useState('')
  const [streaming, setStreaming] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  async function handleSend() {
    const trimmed = content.trim()
    if (!trimmed || streaming) return

    setContent('')
    setStreaming(true)
    onStreamStart()

    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return

    const res = await fetch(`${API_URL}/chat/threads/${threadId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ content: trimmed }),
    })

    if (!res.ok || !res.body) {
      setStreaming(false)
      onStreamEnd()
      return
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      for (const line of chunk.split('\n')) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6)
        if (data === '[DONE]') continue
        try {
          const parsed = JSON.parse(data) as { delta: string }
          onStreamDelta(parsed.delta)
        } catch {
          // ignore malformed lines
        }
      }
    }

    setStreaming(false)
    onStreamEnd()
    textareaRef.current?.focus()
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="border-t border-border p-4">
      <div className="max-w-3xl mx-auto flex gap-2 items-end">
        <Textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message… (Enter to send, Shift+Enter for new line)"
          rows={1}
          className="resize-none min-h-[40px] max-h-[200px] overflow-y-auto"
          disabled={streaming}
        />
        <Button onClick={handleSend} disabled={!content.trim() || streaming} size="icon">
          <SendHorizontal className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
