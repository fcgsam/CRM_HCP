import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { editInteractionTool, fetchInteractions } from '../store/slices/interactionSlice'
import toast from 'react-hot-toast'
import { X, Save, Plus } from 'lucide-react'
import styles from './EditInteractionModal.module.css'

const FIELDS = [
  { value: 'summary',           label: 'Summary',             type: 'text' },
  { value: 'rep_name',          label: 'Rep Name',            type: 'text' },
  { value: 'interaction_type',  label: 'Interaction Type',    type: 'text' },
  { value: 'location',          label: 'Location',            type: 'text' },
  { value: 'raw_notes',         label: 'Raw Notes',           type: 'textarea', hint: 'AI will re-summarize when saved' },
  { value: 'status',            label: 'Status',              type: 'text' },
  { value: 'sentiment_score',   label: 'Sentiment Score',     type: 'sentiment' },
  { value: 'products_discussed',label: 'Products Discussed',  type: 'tags' },
  { value: 'key_messages',      label: 'Key Messages',        type: 'tags' },
  { value: 'objections',        label: 'Objections',          type: 'tags' },
  { value: 'outcomes',          label: 'Outcomes',            type: 'tags' },
  { value: 'follow_up_actions', label: 'Follow-up Actions',   type: 'tags' },
]

const SENTIMENT_OPTIONS = [
  { value: '0.85', label: '😊 Positive' },
  { value: '0.5',  label: '😐 Neutral'  },
  { value: '0.15', label: '😟 Negative' },
]

function TagInput({ tags, onChange }) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const t = draft.trim()
    if (t && !tags.includes(t)) onChange([...tags, t])
    setDraft('')
  }

  const remove = (i) => onChange(tags.filter((_, idx) => idx !== i))

  return (
    <div className={styles.tagWrap}>
      <div className={styles.tagList}>
        {tags.map((t, i) => (
          <span key={i} className={styles.tag}>
            {t}
            <button type="button" onClick={() => remove(i)} className={styles.tagX}><X size={11} /></button>
          </span>
        ))}
      </div>
      <div className={styles.tagRow}>
        <input
          className={styles.tagInput}
          placeholder="Type and press Enter or Add…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
        />
        <button type="button" className={styles.tagAddBtn} onClick={add}>
          <Plus size={13} /> Add
        </button>
      </div>
    </div>
  )
}

export default function EditInteractionModal({ interaction, onClose }) {
  const dispatch = useDispatch()

  const [field, setField] = useState('summary')
  const [loading, setLoading] = useState(false)

  const currentFieldDef = FIELDS.find(f => f.value === field)

  const getInitialValue = (f) => {
    const raw = interaction[f]
    if (f === 'sentiment_score') {
      // snap to nearest option string
      const score = raw ?? 0.5
      const options = [0.15, 0.5, 0.85]
      const snapped = options.reduce((a, b) => Math.abs(b - score) < Math.abs(a - score) ? b : a)
      return String(snapped)
    }
    if (Array.isArray(raw)) return raw
    return raw || ''
  }

  const [value, setValue] = useState(() => getInitialValue('summary'))

  const onFieldChange = (f) => {
    setField(f)
    setValue(getInitialValue(f))
  }

  const handleSave = async () => {
    const fieldDef = FIELDS.find(f => f.value === field)
    let serialized = value

    if (fieldDef?.type === 'tags') {
      if (!Array.isArray(value) || value.length === 0) { toast.error('Add at least one item'); return }
      serialized = JSON.stringify(value)
    } else if (fieldDef?.type === 'sentiment') {
      serialized = value  // already a string like "0.85"
    } else {
      if (!String(value).trim()) { toast.error('Value cannot be empty'); return }
    }

    setLoading(true)
    try {
      await dispatch(editInteractionTool({
        interaction_id: interaction.id,
        field,
        new_value: String(serialized),
      })).unwrap()
      toast.success('Interaction updated')
      dispatch(fetchInteractions())
      onClose()
    } catch {
      toast.error('Failed to update')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <div className={styles.title}>Edit Interaction #{interaction.id}</div>
            <div className={styles.sub}>{interaction.hcp_name}</div>
          </div>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>

        <div className={styles.body}>
          <div className={styles.fieldRow}>
            <label className={styles.label}>Field to Edit</label>
            <select
              className={styles.select}
              value={field}
              onChange={(e) => onFieldChange(e.target.value)}
            >
              {FIELDS.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </div>

          {currentFieldDef?.hint && (
            <div className={styles.hint}>{currentFieldDef.hint}</div>
          )}

          <div className={styles.fieldRow}>
            <label className={styles.label}>New Value</label>

            {currentFieldDef?.type === 'tags' ? (
              <TagInput
                tags={Array.isArray(value) ? value : []}
                onChange={setValue}
              />
            ) : currentFieldDef?.type === 'sentiment' ? (
              <div className={styles.sentimentRow}>
                {SENTIMENT_OPTIONS.map((opt) => (
                  <label key={opt.value} className={`${styles.sentimentOpt} ${value === opt.value ? styles.sentimentActive : ''}`}>
                    <input type="radio" name="edit_sentiment" checked={value === opt.value} onChange={() => setValue(opt.value)} />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            ) : currentFieldDef?.type === 'textarea' ? (
              <textarea
                className={styles.textarea}
                rows={5}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            ) : (
              <input
                className={styles.input}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            )}
          </div>
        </div>

        <div className={styles.footer}>
          <button className={styles.cancelBtn} onClick={onClose}>Cancel</button>
          <button className={styles.saveBtn} onClick={handleSave} disabled={loading}>
            <Save size={14} />
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}
