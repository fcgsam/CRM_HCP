import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { deleteInteraction, fetchInteractions } from '../store/slices/interactionSlice'
import { Calendar, User, MapPin, Trash2, Edit2, ChevronDown, ChevronUp, Filter } from 'lucide-react'
import toast from 'react-hot-toast'
import SentimentBadge from '../components/SentimentBadge'
import EditInteractionModal from '../components/EditInteractionModal'
import ToolsPanel from '../components/ToolsPanel'
import styles from './InteractionHistoryPage.module.css'

export default function InteractionHistoryPage() {
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const interactions = useSelector((s) => s.interactions.list)
  const hcps = useSelector((s) => s.hcps.list)
  const loading = useSelector((s) => s.interactions.loading)

  // Initialize filter from URL ?hcp=id
  const [filterHcp, setFilterHcp] = useState(searchParams.get('hcp') || '')
  const [expanded, setExpanded] = useState(null)
  const [editTarget, setEditTarget] = useState(null)

  // Sync filter changes back to URL
  const handleFilterChange = (val) => {
    setFilterHcp(val)
    if (val) setSearchParams({ hcp: val })
    else setSearchParams({})
  }

  const filtered = filterHcp
    ? interactions.filter((i) => String(i.hcp_id) === filterHcp)
    : interactions

  const toggleExpand = (id) => setExpanded((p) => (p === id ? null : id))

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this interaction?')) return
    await dispatch(deleteInteraction(id))
    toast.success('Interaction deleted')
    dispatch(fetchInteractions())
  }

  const formatDate = (dt) => {
    if (!dt) return '—'
    return new Date(dt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>
            {filterHcp
              ? `${hcps.find(h => String(h.id) === filterHcp)?.name || 'HCP'} — History`
              : 'Interaction History'}
          </h1>
          <p className={styles.subtitle}>{filtered.length} interaction{filtered.length !== 1 ? 's' : ''} logged</p>
        </div>
        <div className={styles.filterBar}>
          <Filter size={14} />
          <select className={styles.filterSelect} value={filterHcp} onChange={(e) => handleFilterChange(e.target.value)}>
            <option value="">All HCPs</option>
            {hcps.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </div>
      </div>

      {loading && <div className={styles.loading}>Loading…</div>}

      <div className={styles.list}>
        {filtered.length === 0 && !loading && (
          <div className={styles.empty}>No interactions logged yet. Head to "Log Interaction" to get started.</div>
        )}
        {filtered.map((i) => (
          <div key={i.id} className={styles.card}>
            <div className={styles.cardHeader} onClick={() => toggleExpand(i.id)}>
              <div className={styles.cardLeft}>
                <div className={styles.typeBadge}>{i.interaction_type?.replace('_', ' ')}</div>
                <div>
                  <div className={styles.hcpName}>{i.hcp_name || `HCP #${i.hcp_id}`}</div>
                  <div className={styles.cardMeta}>
                    <span><Calendar size={11}/>{formatDate(i.interaction_date)}</span>
                    {i.location && <span><MapPin size={11}/>{i.location}</span>}
                    <span><User size={11}/>{i.rep_name}</span>
                  </div>
                </div>
              </div>
              <div className={styles.cardRight}>
                <SentimentBadge score={i.sentiment_score} />
                <button className={styles.iconBtn} onClick={(e) => { e.stopPropagation(); setEditTarget(i) }} title="Edit">
                  <Edit2 size={14} />
                </button>
                <button className={`${styles.iconBtn} ${styles.danger}`} onClick={(e) => { e.stopPropagation(); handleDelete(i.id) }} title="Delete">
                  <Trash2 size={14} />
                </button>
                {expanded === i.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {expanded === i.id && (
              <div className={styles.cardBody}>
                {i.summary && (
                  <div className={styles.section}>
                    <div className={styles.sectionLabel}>Summary</div>
                    <p className={styles.summary}>{i.summary}</p>
                  </div>
                )}
                {i.products_discussed?.length > 0 && (
                  <div className={styles.section}>
                    <div className={styles.sectionLabel}>Products Discussed</div>
                    <div className={styles.tags}>
                      {i.products_discussed.map((p, idx) => <span key={idx} className={styles.tag}>{p}</span>)}
                    </div>
                  </div>
                )}
                {i.key_messages?.length > 0 && (
                  <div className={styles.section}>
                    <div className={styles.sectionLabel}>Key Messages</div>
                    <ul className={styles.ul}>{i.key_messages.map((m, idx) => <li key={idx}>{m}</li>)}</ul>
                  </div>
                )}
                {i.objections?.length > 0 && (
                  <div className={styles.section}>
                    <div className={styles.sectionLabel}>Objections</div>
                    <ul className={styles.ul}>{i.objections.map((o, idx) => <li key={idx}>{o}</li>)}</ul>
                  </div>
                )}
                {i.outcomes?.length > 0 && (
                  <div className={styles.section}>
                    <div className={styles.sectionLabel}>Outcomes</div>
                    <ul className={styles.ul}>{i.outcomes.map((o, idx) => <li key={idx}>{o}</li>)}</ul>
                  </div>
                )}
                {i.follow_up_actions?.length > 0 && (
                  <div className={styles.section}>
                    <div className={styles.sectionLabel}>Follow-up Actions</div>
                    <ul className={styles.ul}>{i.follow_up_actions.map((a, idx) => <li key={idx}>{a}</li>)}</ul>
                  </div>
                )}
                {i.raw_notes && (
                  <div className={styles.section}>
                    <div className={styles.sectionLabel}>Raw Notes</div>
                    <p className={styles.rawNotes}>{i.raw_notes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {editTarget && (
        <EditInteractionModal interaction={editTarget} onClose={() => setEditTarget(null)} />
      )}

      <ToolsPanel />
    </div>
  )
}
