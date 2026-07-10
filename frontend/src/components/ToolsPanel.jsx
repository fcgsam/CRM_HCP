import { useState } from 'react'
import { useSelector } from 'react-redux'
import api from '../api'
import {
  User, BarChart2, Zap, ChevronDown, ChevronUp,
  Loader, Building2, MapPin, Mail, Calendar, TrendingUp,
} from 'lucide-react'
import styles from './ToolsPanel.module.css'

// ── Tool 3 result renderer ────────────────────────────────────────────────────
function HCPProfileCard({ data }) {
  if (!data?.success) return <div className={styles.errorBox}>{data?.error || 'No data'}</div>
  const { hcp, recent_interactions } = data

  const sentimentLabel = (s) => {
    if (s == null) return null
    if (s >= 0.7) return { label: 'Positive', cls: styles.positive }
    if (s >= 0.4) return { label: 'Neutral',  cls: styles.neutral  }
    return              { label: 'Negative', cls: styles.negative }
  }

  return (
    <div className={styles.profileCard}>
      <div className={styles.profileHeader}>
        <div className={styles.profileAvatar}>
          {hcp.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
        </div>
        <div>
          <div className={styles.profileName}>{hcp.name}</div>
          <div className={styles.profileSpecialty}>{hcp.specialty}</div>
        </div>
      </div>
      <div className={styles.profileMeta}>
        {hcp.institution && <span><Building2 size={12}/>{hcp.institution}</span>}
        {hcp.territory   && <span><MapPin size={12}/>{hcp.territory}</span>}
        {hcp.email       && <span><Mail size={12}/>{hcp.email}</span>}
      </div>

      {recent_interactions?.length > 0 ? (
        <div className={styles.interactions}>
          <div className={styles.interactionsTitle}>
            Recent Interactions ({recent_interactions.length})
          </div>
          {recent_interactions.map((i) => {
            const s = sentimentLabel(i.sentiment_score)
            return (
              <div key={i.id} className={styles.interactionRow}>
                <div className={styles.interactionLeft}>
                  <div className={styles.interactionType}>{i.type?.replace('_', ' ')}</div>
                  <div className={styles.interactionDate}>
                    <Calendar size={11}/>
                    {i.date ? new Date(i.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                  </div>
                  {i.summary && <div className={styles.interactionSummary}>{i.summary}</div>}
                </div>
                {s && <span className={`${styles.sentimentPill} ${s.cls}`}>{s.label}</span>}
              </div>
            )
          })}
        </div>
      ) : (
        <div className={styles.noInteractions}>No interactions logged yet.</div>
      )}
    </div>
  )
}

// ── Tool 4 result renderer ────────────────────────────────────────────────────
function SentimentCard({ data }) {
  if (!data?.success) return <div className={styles.errorBox}>{data?.error || 'No data'}</div>
  const levelColor = { high: '#059669', medium: '#d97706', low: '#dc2626' }
  const sentColor  = { positive: '#059669', neutral: '#d97706', negative: '#dc2626' }
  return (
    <div className={styles.sentimentCard}>
      <div className={styles.sentimentRow}>
        <div className={styles.sentimentScore} style={{ color: sentColor[data.label] || '#374151' }}>
          {Math.round((data.score ?? 0) * 100)}%
        </div>
        <div>
          <div className={styles.sentimentLabel} style={{ color: sentColor[data.label] }}>
            {data.label?.charAt(0).toUpperCase() + data.label?.slice(1)}
          </div>
          <div className={styles.engagementLabel}>
            Engagement: <strong style={{ color: levelColor[data.engagement_level] }}>{data.engagement_level}</strong>
          </div>
        </div>
      </div>
      {data.key_signals?.length > 0 && (
        <div className={styles.signals}>
          {data.key_signals.map((s, i) => <span key={i} className={styles.signalTag}>{s}</span>)}
        </div>
      )}
      {data.recommendation && (
        <div className={styles.recommendation}>
          <TrendingUp size={13}/> {data.recommendation}
        </div>
      )}
    </div>
  )
}

// ── Tool 5 result renderer ────────────────────────────────────────────────────
function FollowUpCard({ data }) {
  if (!data?.success) return <div className={styles.errorBox}>{data?.error || 'No data'}</div>
  const priorityClass = { high: 'priorityHigh', medium: 'priorityMedium', low: 'priorityLow' }
  return (
    <div className={styles.followupCard}>
      {data.recommendations?.map((r, i) => (
        <div key={i} className={`${styles.recRow} ${styles[priorityClass[r.priority]]}`}>
          <span className={`${styles.recPriority} ${styles[r.priority]}`}>
            {r.priority?.toUpperCase()}
          </span>
          <div>
            <div className={styles.recAction}>{r.action}</div>
            <div className={styles.recRationale}>{r.rationale}</div>
          </div>
        </div>
      ))}
      {data.suggested_products?.length > 0 && (
        <div className={styles.recSection}>
          <div className={styles.recSectionTitle}>Suggested Products</div>
          <div className={styles.tagRow}>
            {data.suggested_products.map((p, i) => <span key={i} className={styles.productTag}>{p}</span>)}
          </div>
        </div>
      )}
      {data.optimal_visit_timing && (
        <div className={styles.timing}><Calendar size={12}/> Best timing: {data.optimal_visit_timing}</div>
      )}
    </div>
  )
}

// ── Main panel ────────────────────────────────────────────────────────────────
const SENTIMENT_EXAMPLES = [
  'Dr. Patel was very enthusiastic about prescribing CardioPlus for new patients. He agreed to try it with 5 patients and requested more clinical data.',
  'The HCP was hesitant and raised concerns about side effects and insurance coverage. They were not ready to commit.',
  'A routine check-in. Dr. Chen acknowledged receiving the brochures but had no strong opinion either way.',
]

const FOLLOWUP_CONTEXTS = [
  'HCP raised concerns about dosage for elderly patients in the last visit',
  'HCP showed strong interest in CardioPlus but needs more efficacy data',
  'First visit — no prior history',
]

export default function ToolsPanel() {
  const hcps = useSelector((s) => s.hcps.list)
  const [open, setOpen]     = useState(null)
  const [results, setResults] = useState({})
  const [loading, setLoading] = useState({})

  const [profileHcp,    setProfileHcp]    = useState('')
  const [sentimentText, setSentimentText] = useState('')
  const [followupHcp,   setFollowupHcp]   = useState('')
  const [followupCtx,   setFollowupCtx]   = useState('')

  const run = async (id, fn) => {
    setLoading(p => ({ ...p, [id]: true }))
    try {
      const data = await fn()
      setResults(p => ({ ...p, [id]: data }))
    } catch (e) {
      setResults(p => ({ ...p, [id]: { success: false, error: e.message } }))
    } finally {
      setLoading(p => ({ ...p, [id]: false }))
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.heading}><Zap size={15} className={styles.headingIcon}/>LangGraph AI Tools Demo</div>

      {/* ── Tool 3 ── */}
      <div className={styles.card}>
        <div className={styles.cardHeader} onClick={() => setOpen(o => o === 'profile' ? null : 'profile')}>
          <div className={styles.cardLeft}>
            <div className={styles.iconBox} style={{ background: '#f0fdf4' }}><User size={16} style={{ color: '#059669' }}/></div>
            <div>
              <div className={styles.cardTitle}>Tool 3 – Get HCP Profile</div>
              <div className={styles.cardDesc}>Fetch full HCP profile + recent interaction history.</div>
            </div>
          </div>
          {open === 'profile' ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}
        </div>
        {open === 'profile' && (
          <div className={styles.cardBody}>
            <select className={styles.input} value={profileHcp} onChange={e => setProfileHcp(e.target.value)}>
              <option value="">Select HCP…</option>
              {hcps.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
            <button className={styles.runBtn} style={{ background: '#059669' }}
              onClick={() => run('profile', async () => {
                if (!profileHcp) throw new Error('Select an HCP first')
                const { data } = await api.get(`/tools/hcp-profile/${profileHcp}`)
                return data
              })} disabled={loading.profile}>
              {loading.profile ? <Loader size={13} className={styles.spin}/> : <User size={13}/>} Run Tool
            </button>
            {results.profile && <HCPProfileCard data={results.profile}/>}
          </div>
        )}
      </div>

      {/* ── Tool 4 ── */}
      <div className={styles.card}>
        <div className={styles.cardHeader} onClick={() => setOpen(o => o === 'sentiment' ? null : 'sentiment')}>
          <div className={styles.cardLeft}>
            <div className={styles.iconBox} style={{ background: '#fffbeb' }}><BarChart2 size={16} style={{ color: '#d97706' }}/></div>
            <div>
              <div className={styles.cardTitle}>Tool 4 – Analyze Sentiment</div>
              <div className={styles.cardDesc}>Score the tone and engagement of interaction notes.</div>
            </div>
          </div>
          {open === 'sentiment' ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}
        </div>
        {open === 'sentiment' && (
          <div className={styles.cardBody}>
            <div className={styles.examplesLabel}>Try an example:</div>
            <div className={styles.examples}>
              {SENTIMENT_EXAMPLES.map((ex, i) => (
                <button key={i} className={styles.exampleBtn} onClick={() => setSentimentText(ex)}>
                  {ex.slice(0, 70)}…
                </button>
              ))}
            </div>
            <textarea className={styles.textarea} rows={4}
              placeholder="Paste interaction notes to analyze…"
              value={sentimentText} onChange={e => setSentimentText(e.target.value)}/>
            <button className={styles.runBtn} style={{ background: '#d97706' }}
              onClick={() => run('sentiment', async () => {
                if (!sentimentText.trim()) throw new Error('Enter some text first')
                const { data } = await api.post('/tools/analyze-sentiment', { text: sentimentText })
                return data
              })} disabled={loading.sentiment}>
              {loading.sentiment ? <Loader size={13} className={styles.spin}/> : <BarChart2 size={13}/>} Run Tool
            </button>
            {results.sentiment && <SentimentCard data={results.sentiment}/>}
          </div>
        )}
      </div>

      {/* ── Tool 5 ── */}
      <div className={styles.card}>
        <div className={styles.cardHeader} onClick={() => setOpen(o => o === 'followup' ? null : 'followup')}>
          <div className={styles.cardLeft}>
            <div className={styles.iconBox} style={{ background: '#f5f3ff' }}><Zap size={16} style={{ color: '#7c3aed' }}/></div>
            <div>
              <div className={styles.cardTitle}>Tool 5 – Suggest Follow-Up</div>
              <div className={styles.cardDesc}>Generate AI next-best-action recommendations for an HCP.</div>
            </div>
          </div>
          {open === 'followup' ? <ChevronUp size={15}/> : <ChevronDown size={15}/>}
        </div>
        {open === 'followup' && (
          <div className={styles.cardBody}>
            <select className={styles.input} value={followupHcp} onChange={e => setFollowupHcp(e.target.value)}>
              <option value="">Select HCP…</option>
              {hcps.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
            <div className={styles.examplesLabel}>Try an example context:</div>
            <div className={styles.examples}>
              {FOLLOWUP_CONTEXTS.map((ex, i) => (
                <button key={i} className={styles.exampleBtn} onClick={() => setFollowupCtx(ex)}>{ex}</button>
              ))}
            </div>
            <input className={styles.input} placeholder="Additional context (optional)…"
              value={followupCtx} onChange={e => setFollowupCtx(e.target.value)}/>
            <button className={styles.runBtn} style={{ background: '#7c3aed' }}
              onClick={() => run('followup', async () => {
                if (!followupHcp) throw new Error('Select an HCP first')
                const { data } = await api.post('/tools/suggest-follow-up', {
                  hcp_id: parseInt(followupHcp), context: followupCtx || null
                })
                return data
              })} disabled={loading.followup}>
              {loading.followup ? <Loader size={13} className={styles.spin}/> : <Zap size={13}/>} Run Tool
            </button>
            {results.followup && <FollowUpCard data={results.followup}/>}
          </div>
        )}
      </div>
    </div>
  )
}
