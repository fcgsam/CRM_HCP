import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { logInteractionTool, fetchInteractions } from '../store/slices/interactionSlice'
import toast from 'react-hot-toast'
import { Search, Plus, Sparkles } from 'lucide-react'
import SentimentBadge from './SentimentBadge'
import styles from './LogForm.module.css'

const INTERACTION_TYPES = ['Meeting', 'Phone Call', 'Email', 'Virtual', 'Conference']
const SENTIMENT_OPTIONS = [
  { value: 0.85, label: 'Positive', emoji: '😊' },
  { value: 0.5,  label: 'Neutral',  emoji: '😐' },
  { value: 0.15, label: 'Negative', emoji: '😟' },
]

export default function LogForm({ form, setForm, onReset }) {
  const dispatch = useDispatch()
  const hcps = useSelector((s) => s.hcps.list)
  const loading = useSelector((s) => s.interactions.loading)

  const [hcpDropOpen, setHcpDropOpen] = useState(false)
  const [result, setResult] = useState(null)

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))

  const filteredHcps = hcps.filter((h) =>
    h.name.toLowerCase().includes((form.hcp_search || '').toLowerCase()) ||
    (h.specialty || '').toLowerCase().includes((form.hcp_search || '').toLowerCase())
  )

  const selectHcp = (hcp) => {
    setForm((p) => ({ ...p, hcp_id: hcp.id, hcp_search: hcp.name }))
    setHcpDropOpen(false)
  }

  const buildRawNotes = () => {
    const parts = []
    if (form.topics_discussed) parts.push(`Topics discussed: ${form.topics_discussed}`)
    if (form.materials_shared) parts.push(`Materials shared: ${form.materials_shared}`)
    if (form.samples_distributed) parts.push(`Samples distributed: ${form.samples_distributed}`)
    if (form.outcomes) parts.push(`Outcomes: ${form.outcomes}`)
    if (form.follow_up_actions) parts.push(`Follow-up actions: ${form.follow_up_actions}`)
    if (form.attendees) parts.push(`Attendees: ${form.attendees}`)
    return parts.join('\n')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.hcp_id) { toast.error('Please select an HCP'); return }
    const raw_notes = buildRawNotes()
    if (!raw_notes.trim()) { toast.error('Please fill in at least Topics Discussed'); return }

    const toastId = toast.loading('Logging interaction…')
    try {
      const payload = {
        hcp_id: parseInt(form.hcp_id),
        raw_notes,
        rep_name: form.rep_name,
        interaction_type: form.interaction_type.toLowerCase().replace(/ /g, '_'),
        interaction_date: `${form.interaction_date}T${form.interaction_time}:00`,
        location: form.location || undefined,
        user_sentiment: form.sentiment_score,  // user-selected sentiment, overrides AI
      }
      const res = await dispatch(logInteractionTool(payload)).unwrap()
      toast.success('Interaction logged!', { id: toastId })
      setResult(res)
      dispatch(fetchInteractions())
    } catch {
      toast.error('Failed to log interaction', { id: toastId })
    }
  }

  const reset = () => {
    setResult(null)
    onReset()
  }

  if (result) {
    return (
      <div className={styles.wrap}>
        <div className={styles.resultCard}>
          <div className={styles.resultHeader}>
            <Sparkles size={18} className={styles.sparkle} />
            <span className={styles.resultTitle}>Logged — ID #{result.interaction_id}</span>
            <SentimentBadge score={result.sentiment_score} />
          </div>
          <p className={styles.resultSummary}>{result.summary}</p>
          {result.follow_up_actions?.length > 0 && (
            <div className={styles.resultSection}>
              <div className={styles.resultLabel}>Follow-up Actions</div>
              <ul className={styles.ul}>{result.follow_up_actions.map((a, i) => <li key={i}>{a}</li>)}</ul>
            </div>
          )}
          <button className={styles.newBtn} onClick={reset}>Log Another</button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.pageTitle}>Log HCP Interaction</div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.sectionTitle}>Interaction Details</div>

        <div className={styles.grid2}>
          {/* HCP Search */}
          <div className={styles.field}>
            <label className={styles.label}>HCP Name</label>
            <div className={styles.hcpWrap}>
              <Search size={14} className={styles.hcpIcon} />
              <input
                className={styles.hcpInput}
                placeholder="Search or select HCP..."
                value={form.hcp_search || ''}
                onChange={(e) => { set('hcp_search', e.target.value); setHcpDropOpen(true) }}
                onFocus={() => setHcpDropOpen(true)}
                onBlur={() => setTimeout(() => setHcpDropOpen(false), 150)}
              />
              {hcpDropOpen && filteredHcps.length > 0 && (
                <div className={styles.hcpDrop}>
                  {filteredHcps.map((h) => (
                    <div key={h.id} className={styles.hcpOption} onMouseDown={() => selectHcp(h)}>
                      <span className={styles.hcpOptionName}>{h.name}</span>
                      <span className={styles.hcpOptionSub}>{h.specialty} · {h.institution}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Interaction Type</label>
            <select className={styles.select} value={form.interaction_type} onChange={(e) => set('interaction_type', e.target.value)}>
              {INTERACTION_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div className={styles.grid2}>
          <div className={styles.field}>
            <label className={styles.label}>Date</label>
            <input className={styles.input} type="date" value={form.interaction_date} onChange={(e) => set('interaction_date', e.target.value)} />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Time</label>
            <input className={styles.input} type="time" value={form.interaction_time} onChange={(e) => set('interaction_time', e.target.value)} />
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Attendees</label>
          <input className={styles.input} placeholder="Enter names..." value={form.attendees} onChange={(e) => set('attendees', e.target.value)} />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Topics Discussed</label>
          <textarea className={styles.textarea} rows={4} placeholder="Enter key discussion points..." value={form.topics_discussed} onChange={(e) => set('topics_discussed', e.target.value)} />
        </div>

        <div className={styles.sectionTitle}>Materials Shared / Samples Distributed</div>

        <div className={styles.subsectionLabel}>Materials Shared</div>
        <div className={styles.addRow}>
          <input className={styles.input} placeholder="Brochures, studies, slides..." value={form.materials_shared} onChange={(e) => set('materials_shared', e.target.value)} />
        </div>

        <div className={styles.subsectionLabel} style={{ marginTop: 10 }}>Samples Distributed</div>
        <div className={styles.addRow}>
          <input className={styles.input} placeholder="No samples added..." value={form.samples_distributed} onChange={(e) => set('samples_distributed', e.target.value)} />
        </div>

        <div className={styles.field} style={{ marginTop: 4 }}>
          <div className={styles.subsectionLabel}>Observed/Inferred HCP Sentiment</div>
          <div className={styles.sentimentRow}>
            {SENTIMENT_OPTIONS.map((opt) => (
              <label key={opt.label} className={`${styles.sentimentOption} ${form.sentiment_score === opt.value ? styles.sentimentActive : ''}`}>
                <input type="radio" name="sentiment" checked={form.sentiment_score === opt.value} onChange={() => set('sentiment_score', opt.value)} />
                <span>{opt.emoji} {opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Outcomes</label>
          <textarea className={styles.textarea} rows={3} placeholder="Key outcomes or agreements..." value={form.outcomes} onChange={(e) => set('outcomes', e.target.value)} />
        </div>

        <div className={styles.field}>
          <label className={styles.label}>Follow-up Actions</label>
          <textarea className={styles.textarea} rows={3} placeholder="Next steps, tasks..." value={form.follow_up_actions} onChange={(e) => set('follow_up_actions', e.target.value)} />
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.cancelBtn} onClick={reset}>Clear</button>
          <button type="submit" className={styles.submitBtn} disabled={loading}>
            <Sparkles size={14} />
            {loading ? 'Logging…' : 'Log Interaction'}
          </button>
        </div>
      </form>
    </div>
  )
}
