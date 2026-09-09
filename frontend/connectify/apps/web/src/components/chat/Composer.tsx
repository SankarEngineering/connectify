import { SendHorizonal } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react"

interface ComposerProps {
  channelName: string
  disabled?: boolean
  sending?: boolean
  error?: string | null
  onSend: (content: string) => Promise<void> | void
}

export function Composer({ channelName, disabled, sending, error, onSend }: ComposerProps) {
  const [value, setValue] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const node = textareaRef.current
    if (!node) return
    node.style.height = "0px"
    node.style.height = Math.min(node.scrollHeight, 160) + "px"
  }, [value])

  async function submit() {
    const content = value.trim()
    if (!content || disabled || sending) return
    try {
      await onSend(content)
      setValue("")
      textareaRef.current?.focus()
    } catch {
      textareaRef.current?.focus()
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      void submit()
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-border bg-background px-4 py-2.5"
    >
      <label htmlFor="message-composer" className="sr-only">
        Message {channelName}
      </label>
      <div className="flex items-end gap-2 rounded-md border border-input bg-background px-3 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
        <textarea
          id="message-composer"
          ref={textareaRef}
          rows={1}
          value={value}
          disabled={disabled || sending}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Message ${channelName}`}
          className="max-h-40 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={disabled || sending || !value.trim()}
          aria-label="Send message"
          className="mb-0.5 flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
        >
          <SendHorizonal className="size-4" aria-hidden />
        </button>
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground">
        <kbd className="rounded border border-border px-1 font-sans">Enter</kbd> to send ·{" "}
        <kbd className="rounded border border-border px-1 font-sans">Shift+Enter</kbd> for a new line
        {error ? (
          <span role="alert" className="ml-2 text-destructive">
            {error}
          </span>
        ) : null}
      </p>
    </form>
  )
}
