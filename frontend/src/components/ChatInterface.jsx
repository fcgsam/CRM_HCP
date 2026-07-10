import { useState, useRef, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { sendChatMessage, addUserMessage, clearChat } from '../store/slices/chatSlice'
import { fetchInteractions } from '../store/slices/interactionSlice'
import { Send, Trash2, Bot, User, Loader, Sparkles, Zap } from 'lucide-react'
import styles from './ChatInterface.module.css'

const SUGGESTIONS = [
  "Log a visit: I met Dr. Sarah Mitchell today at Memorial Cancer Center. We discussed Keytruda for her lung cancer patients. She was very interested but raised concerns about side effects and insurance coverage. She agreed to prescribe for 2 new patients and wants follow-up materials.",
  "What is Dr. Mitchell's interaction history?",
  "Analyze the sentiment of my last visit notes",
  "Suggest follow-up actions for HCP 1",
]

export default function ChatInterface() {
  const dispatch = useDispatch()
  const hcps = useSelector((s) => s.hcps.list)
  const { messages, loading } = useSelector((s) => s.chat)
  const [input, setInput] = useState('')
  const [selectedHcpId, setSelectedHcpId] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    dispatch(addUserMessage(text))
    const history = messages.map((m) => ({ role: m.role, content: m.content }))
    await dispatch(sendChatMessage({ message: text, hcpId: selectedHcpId || null, history }))
    dispatch(fetchInteractions())
  }

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <Bot size={16} className={styles.botIcon} />
          <span className={styles.toolbarTitle}>AI CRM Assistant</span>
          <span className={styles.modelBadge}>llama-3.3-70b</span>
        </div>
        <div className={styles.toolbarRight}>
          <select
            className={styles.hcpSelect}
            value={selectedHcpId}
            onChange={(e) => setSelectedHcpId(e.target.value)}
          >
            <option value="">No HCP context</option>
            {hcps.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
          <button className={styles.clearBtn} onClick={() => dispatch(clearChat())} title="Clear chat">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className={styles.messages}>
        {messages.length === 0 && (
          <div className={styles.empty}>
            <Sparkles size={32} className={styles.emptyIcon} />
            <div className={styles.emptyTitle}>Chat with your AI assistant</div>
            <p className={styles.emptyText}>Describe your HCP visit in natural language and the AI will log, analyze, and structure it for you.</p>
            <div className={styles.suggestions}>
              {SUGGESTIONS.map((s, i) => (
                <button key={i} className={styles.suggestion} onClick={() => setInput(s)}>
                  <Zap size={12} />
                  {s.length > 60 ? s.slice(0, 60) + '…' : s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`${styles.msg} ${styles[msg.role]}`}>
            <div className={styles.msgAvatar}>
              {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className={styles.msgBody}>
              <div className={styles.msgContent}>{msg.content}</div>
              {msg.action_taken && (
                <div className={styles.actionTag}>
                  <Zap size={11} />
                  Tool used: {msg.action_taken.replace(/_/g, ' ')}
                  {msg.interaction_id && ` · Interaction #${msg.interaction_id}`}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className={`${styles.msg} ${styles.assistant}`}>
            <div className={styles.msgAvatar}><Bot size={14} /></div>
            <div className={styles.msgBody}>
              <div className={styles.typing}>
                <Loader size={14} className={styles.spin} />
                <span>Thinking…</span>
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className={styles.inputArea}>
        <textarea
          className={styles.chatInput}
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Describe your HCP visit or ask the AI to help you… (Enter to send)"
          disabled={loading}
        />
        <button className={styles.sendBtn} onClick={send} disabled={loading || !input.trim()}>
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}
