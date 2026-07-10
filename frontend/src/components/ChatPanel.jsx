import { useState, useRef, useEffect } from 'react'
import { Bot, Send, Trash2, Loader, CheckCircle, Sparkles } from 'lucide-react'
import api from '../api'
import styles from './ChatPanel.module.css'

export default function ChatPanel({ form, onFill }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const addMsg = (role, content, meta = {}) =>
    setMessages((p) => [...p, { role, content, ...meta }])

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    addMsg('user', text)
    setLoading(true)

    try {
      const { data } = await api.post('/chat/extract', {
        message: text,
        hcp_id: form.hcp_id ? parseInt(form.hcp_id) : null,
        current_form: {
          hcp_search: form.hcp_search,
          attendees: form.attendees,
          topics_discussed: form.topics_discussed,
          materials_shared: form.materials_shared,
          samples_distributed: form.samples_distributed,
          outcomes: form.outcomes,
          follow_up_actions: form.follow_up_actions,
        },
      })

      if (data.success) {
        onFill(data)

        const filled = []
        if (data.hcp_name)             filled.push(`HCP: ${data.hcp_name}`)
        if (data.attendees)            filled.push('attendees')
        if (data.topics_discussed)     filled.push('topics discussed')
        if (data.materials_shared)     filled.push('materials shared')
        if (data.samples_distributed)  filled.push('samples distributed')
        if (data.outcomes)             filled.push('outcomes')
        if (data.follow_up_actions)    filled.push('follow-up actions')
        if (data.sentiment_label)      filled.push(`sentiment (${data.sentiment_label})`)

        const reply = data.ai_reply || `Filled in: ${filled.join(', ')}. Review and click "Log Interaction" when ready.`
        addMsg('assistant', reply, { filled: filled.length > 0 })
      } else {
        addMsg('assistant', data.ai_reply || 'Could not parse your description. Try being more specific.')
      }
    } catch (e) {
      addMsg('assistant', 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const clear = () => setMessages([])

  // Show a summary of current form state in the chat header
  const filledFields = [
    form.hcp_search && `HCP: ${form.hcp_search}`,
    form.attendees && 'Attendees',
    form.topics_discussed && 'Topics',
    form.materials_shared && 'Materials',
    form.samples_distributed && 'Samples',
    form.outcomes && 'Outcomes',
    form.follow_up_actions && 'Follow-ups',
  ].filter(Boolean)

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.botAvatar}><Bot size={14} /></div>
          <div>
            <div className={styles.headerTitle}>AI Assistant</div>
            <div className={styles.headerSub}>Describe your visit — I'll fill the form for you</div>
          </div>
        </div>
        <button className={styles.clearBtn} onClick={clear} title="Clear chat"><Trash2 size={13} /></button>
      </div>

      {/* Form fill status */}
      {filledFields.length > 0 && (
        <div className={styles.formStatus}>
          <CheckCircle size={13} className={styles.checkIcon} />
          <span>Form has: {filledFields.join(' · ')}</span>
        </div>
      )}

      {/* Messages */}
      <div className={styles.messages}>
        {messages.length === 0 && (
          <div className={styles.hint}>
            <Sparkles size={14} className={styles.hintIcon} />
            <span>Log interaction details here (e.g., <em>"Met Dr. Smith, discussed Prodo-X efficacy, positive sentiment, shared brochure"</em>) or ask for help.</span>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`${styles.bubble} ${styles[msg.role]}`}>
            <div className={styles.bubbleText}>{msg.content}</div>
            {msg.filled && (
              <div className={styles.filledTag}>
                <CheckCircle size={11} /> Form updated
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className={`${styles.bubble} ${styles.assistant} ${styles.typing}`}>
            <Loader size={13} className={styles.spin} />
            <span>Extracting details…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className={styles.inputRow}>
        <textarea
          className={styles.input}
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Describe your interaction…"
          disabled={loading}
        />
        <button className={styles.sendBtn} onClick={send} disabled={loading || !input.trim()}>
          <span className={styles.sendLabel}>Fill</span>
          <Send size={14} />
        </button>
      </div>
    </div>
  )
}
