import { useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { createHCP } from '../store/slices/hcpSlice'
import { Search, Plus, User, Building2, MapPin, Mail, X } from 'lucide-react'
import toast from 'react-hot-toast'
import styles from './HCPDirectoryPage.module.css'

const SPECIALTIES = ['Oncology', 'Cardiology', 'Neurology', 'Endocrinology', 'Rheumatology', 'Pulmonology', 'Gastroenterology', 'Internal Medicine', 'Other']

export default function HCPDirectoryPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const hcps = useSelector((s) => s.hcps.list)
  const interactions = useSelector((s) => s.interactions.list)

  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', specialty: '', institution: '', territory: '', email: '', npi_number: '' })

  const filtered = hcps.filter((h) =>
    h.name.toLowerCase().includes(search.toLowerCase()) ||
    (h.specialty || '').toLowerCase().includes(search.toLowerCase()) ||
    (h.institution || '').toLowerCase().includes(search.toLowerCase())
  )

  const interactionCount = (hcpId) => interactions.filter((i) => i.hcp_id === hcpId).length
  const lastInteraction = (hcpId) => {
    const list = interactions.filter((i) => i.hcp_id === hcpId).sort((a, b) => new Date(b.interaction_date) - new Date(a.interaction_date))
    if (!list.length) return null
    return new Date(list[0].interaction_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Name is required'); return }
    try {
      await dispatch(createHCP(form)).unwrap()
      toast.success(`${form.name} added`)
      setShowAdd(false)
      setForm({ name: '', specialty: '', institution: '', territory: '', email: '', npi_number: '' })
    } catch {
      toast.error('Failed to add HCP')
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>HCP Directory</h1>
          <p className={styles.subtitle}>{hcps.length} healthcare professional{hcps.length !== 1 ? 's' : ''} in your territory</p>
        </div>
        <button className={styles.addBtn} onClick={() => setShowAdd(true)}>
          <Plus size={15} /> Add HCP
        </button>
      </div>

      <div className={styles.searchBar}>
        <Search size={15} className={styles.searchIcon} />
        <input className={styles.searchInput} placeholder="Search by name, specialty, or institution..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className={styles.grid}>
        {filtered.map((hcp) => (
          <div key={hcp.id} className={styles.card}>
            <div className={styles.cardTop}>
              <div className={styles.avatar}>{hcp.name.split(' ').map(w => w[0]).slice(0, 2).join('')}</div>
              <div className={styles.cardInfo}>
                <div className={styles.hcpName}>{hcp.name}</div>
                <div className={styles.specialty}>{hcp.specialty || '—'}</div>
              </div>
              <div className={styles.interactionCount}>
                <span className={styles.countNum}>{interactionCount(hcp.id)}</span>
                <span className={styles.countLabel}>visits</span>
              </div>
            </div>

            <div className={styles.cardMeta}>
              {hcp.institution && <span><Building2 size={12} />{hcp.institution}</span>}
              {hcp.territory && <span><MapPin size={12} />{hcp.territory}</span>}
              {hcp.email && <span><Mail size={12} />{hcp.email}</span>}
            </div>

            {lastInteraction(hcp.id) && (
              <div className={styles.lastVisit}>Last visit: {lastInteraction(hcp.id)}</div>
            )}

            <div className={styles.cardActions}>
              <button className={styles.logBtn} onClick={() => navigate('/log')}>
                Log Interaction
              </button>
              <button className={styles.historyBtn} onClick={() => navigate(`/history?hcp=${hcp.id}`)}>
                View History
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className={styles.empty}>No HCPs found. {search ? 'Try a different search.' : 'Add your first HCP above.'}</div>
        )}
      </div>

      {/* Add HCP Modal */}
      {showAdd && (
        <div className={styles.overlay} onClick={() => setShowAdd(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <span className={styles.modalTitle}>Add HCP</span>
              <button onClick={() => setShowAdd(false)}><X size={18} /></button>
            </div>
            <form className={styles.modalForm} onSubmit={handleAdd}>
              <div className={styles.formGrid}>
                <div className={styles.field}>
                  <label>Full Name *</label>
                  <input className={styles.input} value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Dr. Jane Smith" required />
                </div>
                <div className={styles.field}>
                  <label>Specialty</label>
                  <select className={styles.input} value={form.specialty} onChange={(e) => setForm(p => ({ ...p, specialty: e.target.value }))}>
                    <option value="">Select…</option>
                    {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className={styles.field}>
                  <label>Institution</label>
                  <input className={styles.input} value={form.institution} onChange={(e) => setForm(p => ({ ...p, institution: e.target.value }))} placeholder="Hospital or clinic name" />
                </div>
                <div className={styles.field}>
                  <label>Territory</label>
                  <input className={styles.input} value={form.territory} onChange={(e) => setForm(p => ({ ...p, territory: e.target.value }))} placeholder="e.g. Northeast" />
                </div>
                <div className={styles.field}>
                  <label>Email</label>
                  <input className={styles.input} type="email" value={form.email} onChange={(e) => setForm(p => ({ ...p, email: e.target.value }))} placeholder="doctor@hospital.org" />
                </div>
                <div className={styles.field}>
                  <label>NPI Number</label>
                  <input className={styles.input} value={form.npi_number} onChange={(e) => setForm(p => ({ ...p, npi_number: e.target.value }))} placeholder="10-digit NPI" />
                </div>
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelBtn} onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className={styles.saveBtn}><Plus size={14} />Add HCP</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
