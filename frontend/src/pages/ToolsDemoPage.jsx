import { useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../api'
import toast from 'react-hot-toast'
import { FileText, Edit, User, BarChart2, Zap, ChevronDown, ChevronUp, Loader } from 'lucide-react'
import styles from './ToolsDemoPage.module.css'

const tools = [
  {
    id: 'log',
    icon: FileText,
    color: '#2563eb',
    bg: '#eff6ff',
    title: 'Tool 1 – Log Interaction',
    description: 'Captures raw notes and uses the LLM to extract structured data: products, objections, outcomes, follow-ups, and a summary.',
  },
  {
    id: 'edit',
    icon: Edit,
    color: '#7c3aed',
    bg: '#f5f3ff',
    title: 'Tool 2 – Edit Interaction',
    description: 'Modify any field of an existing interaction. Editing raw_notes triggers re-summarization by the LLM.',
  },
  {
    id: 'profile',
    icon: User,
    color: '#059669',
    bg: '#f0fdf4',
    title: 'Tool 3 – Get HCP Profile',
    description: 'Retrieve full HCP profile with recent interaction history to brief the rep before a visit.',
  },
  {
    id: 'sentiment',
    icon: BarChart2,
    color: '#d97706',
    bg: '#fffbeb',
    title: 'Tool 4 – Analyze Sentiment',
    description: 'Analyzes the tone and engagement level of interaction notes using the LLM.',
  },
  {
    id: 'followup',
    icon: Zap,
    color: '#dc2626',
    bg: '#fef2f2',
    title: 'Tool 5 – Suggest Follow-Up',
    description: 'Generates AI-driven next-best-action recommendations based on HCP history and context.',
  },
]

export default function ToolsDemoPage() {
  const hcps = useSelector((s) => s.hcps.list)
  const interactions = useSelector((s) => s.interactions.list)
  const [expanded, setExpanded] = useState('log')
  const [results, setResults] = useState({})
  const [loading, setLoading] = useState({})

  const [logForm, setLogForm] = useState({ hcp_id: '', raw_notes: '', rep_name: 'John Doe', interaction_type: 'in_person' })
  const [editForm, setEditForm] = useState({ interaction_id: '', field: 'summary', new_value: '' })
  const [profileHcpId, setProfileHcpId] = useState('')
  const [sentimentText, setSentimentText] = useState('')
  const [followupForm, setFollowupForm] = useState({ hcp_id: '', context: '' })

  const call = async (toolId, fn) => {
    setLoading((p) => ({ ...p, [toolId]: true }))
    try {
      const result = await fn()
      setResults((p) => ({ ...p, [toolId]: result }))
    } catch (e) {
      toast.error(`Tool failed: ${e.response?.data?.detail || e.message}`)
    } finally {
      setLoading((p) => ({ ...p, [toolId]: false }))
    }
  }

  const runLog = () => call('log', async () => {
    if (!logForm.hcp_id || !logForm.raw_notes) { toast.error('Fill HCP and notes'); throw new Error('') }
    const { data } = await api.post('/tools/log-interaction', { ...logForm, hcp_id: parseInt(logForm.hcp_id) })
    toast.success('Interaction logged!')
    return data
  })

  const runEdit = () => call('edit', async () => {
    if (!editForm.interaction_id || !editForm.new_value) { toast.error('Fill all fields'); throw new Error('') }
    const { data } = await api.post('/tools/edit-interaction', { ...editForm, interaction_id: parseInt(editForm.interaction_id) })
    toast.success('Interaction updated!')
    return data
  })

  const runProfile = () => call('profile', async () => {
    if (!profileHcpId) { toast.error('Select an HCP'); throw new Error('') }
    const { data } = await api.get(`/tools/hcp-profile/${profileHcpId}`)
    return data
  })

  const runSentiment = () => call('sentiment', async () => {
    if (!sentimentText.trim()) { toast.error('Enter text to analyze'); throw new Error('') }
    const { data } = await api.post('/tools/analyze-sentiment', { text: sentimentText })
    return data
  })

  const runFollowup = () => call('followup', async () => {
    if (!followupForm.hcp_id) { toast.error('Select an HCP'); throw new Error('') }
    const { data } = await api.post('/tools/suggest-follow-up', { ...followupForm, hcp_id: parseInt(followupForm.hcp_id) })
    return data
  })

  const runners = { log: runLog, edit: runEdit, profile: runProfile, sentiment: runSentiment, followup: runFollowup }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>AI Tools Demo</h1>
        <p className={styles.subtitle}>Test each LangGraph tool directly — useful for demos and debugging</p>
      </div>

      <div className={styles.list}>
        {tools.map(({ id, icon: Icon, color, bg, title, description }) => (
          <div key={id} className={styles.card}>
            <div className={styles.cardHeader} onClick={() => setExpanded((p) => (p === id ? null : id))}>
              <div className={styles.cardLeft}>
                <div className={styles.iconWrap} style={{ background: bg }}>
                  <Icon size={18} style={{ color }} />
                </div>
                <div>
                  <div className={styles.cardTitle}>{title}</div>
                  <div className={styles.cardDesc}>{description}</div>
                </div>
              </div>
              {expanded === id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>

            {expanded === id && (
              <div className={styles.cardBody}>
                {/* ── Tool 1 ── */}
                {id === 'log' && (
                  <div className={styles.toolForm}>
                    <select className={styles.input} value={logForm.hcp_id} onChange={(e) => setLogForm(p => ({ ...p, hcp_id: e.target.value }))}>
                      <option value="">Select HCP…</option>
                      {hcps.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                    </select>
                    <textarea className={styles.textarea} rows={4} placeholder="Raw interaction notes…" value={logForm.raw_notes} onChange={(e) => setLogForm(p => ({ ...p, raw_notes: e.target.value }))} />
                    <input className={styles.input} placeholder="Rep name" value={logForm.rep_name} onChange={(e) => setLogForm(p => ({ ...p, rep_name: e.target.value }))} />
                  </div>
                )}

                {/* ── Tool 2 ── */}
                {id === 'edit' && (
                  <div className={styles.toolForm}>
                    <select className={styles.input} value={editForm.interaction_id} onChange={(e) => setEditForm(p => ({ ...p, interaction_id: e.target.value }))}>
                      <option value="">Select Interaction…</option>
                      {interactions.map((i) => <option key={i.id} value={i.id}>#{i.id} – {i.hcp_name}</option>)}
                    </select>
                    <select className={styles.input} value={editForm.field} onChange={(e) => setEditForm(p => ({ ...p, field: e.target.value }))}>
                      {['summary', 'raw_notes', 'location', 'status', 'rep_name', 'products_discussed', 'objections', 'outcomes', 'follow_up_actions'].map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                    <textarea className={styles.textarea} rows={3} placeholder="New value…" value={editForm.new_value} onChange={(e) => setEditForm(p => ({ ...p, new_value: e.target.value }))} />
                  </div>
                )}

                {/* ── Tool 3 ── */}
                {id === 'profile' && (
                  <div className={styles.toolForm}>
                    <select className={styles.input} value={profileHcpId} onChange={(e) => setProfileHcpId(e.target.value)}>
                      <option value="">Select HCP…</option>
                      {hcps.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                    </select>
                  </div>
                )}

                {/* ── Tool 4 ── */}
                {id === 'sentiment' && (
                  <div className={styles.toolForm}>
                    <textarea className={styles.textarea} rows={4} placeholder="Paste interaction notes or transcript to analyze…" value={sentimentText} onChange={(e) => setSentimentText(e.target.value)} />
                  </div>
                )}

                {/* ── Tool 5 ── */}
                {id === 'followup' && (
                  <div className={styles.toolForm}>
                    <select className={styles.input} value={followupForm.hcp_id} onChange={(e) => setFollowupForm(p => ({ ...p, hcp_id: e.target.value }))}>
                      <option value="">Select HCP…</option>
                      {hcps.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                    </select>
                    <input className={styles.input} placeholder="Additional context (optional)…" value={followupForm.context} onChange={(e) => setFollowupForm(p => ({ ...p, context: e.target.value }))} />
                  </div>
                )}

                <button
                  className={styles.runBtn}
                  style={{ background: color }}
                  onClick={runners[id]}
                  disabled={loading[id]}
                >
                  {loading[id] ? <Loader size={14} className={styles.spin} /> : <Icon size={14} />}
                  {loading[id] ? 'Running…' : 'Run Tool'}
                </button>

                {results[id] && (
                  <div className={styles.resultBox}>
                    <div className={styles.resultLabel}>Result</div>
                    <pre className={styles.json}>{JSON.stringify(results[id], null, 2)}</pre>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
