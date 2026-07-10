import { useState } from 'react'
import { useSelector } from 'react-redux'
import LogForm from '../components/LogForm'
import ChatPanel from '../components/ChatPanel'
import styles from './LogInteractionPage.module.css'

const defaultForm = {
  hcp_id: '',
  hcp_search: '',
  rep_name: 'John Doe',
  interaction_type: 'Meeting',
  interaction_date: new Date().toISOString().slice(0, 10),
  interaction_time: new Date().toTimeString().slice(0, 5),
  attendees: '',
  topics_discussed: '',
  materials_shared: '',
  samples_distributed: '',
  sentiment_score: 0.85,
  outcomes: '',
  follow_up_actions: '',
  location: '',
}

// Snap a raw sentiment score to the nearest radio value
const snapSentiment = (score) => {
  if (score == null) return null
  const options = [0.15, 0.5, 0.85]
  return options.reduce((a, b) => Math.abs(b - score) < Math.abs(a - score) ? b : a)
}

const TYPE_MAP = {
  in_person: 'Meeting', meeting: 'Meeting',
  phone: 'Phone Call', phone_call: 'Phone Call',
  email: 'Email',
  virtual: 'Virtual',
  conference: 'Conference',
}

export default function LogInteractionPage() {
  const [form, setForm] = useState(defaultForm)
  const hcps = useSelector((s) => s.hcps.list)

  const fillForm = (extracted) => {
    setForm((prev) => {
      const next = { ...prev }

      // HCP name → try to match and set hcp_id
      if (extracted.hcp_name) {
        const match = hcps.find(
          (h) => h.name.toLowerCase().includes(extracted.hcp_name.toLowerCase()) ||
                 extracted.hcp_name.toLowerCase().includes(h.name.split(' ').pop().toLowerCase())
        )
        if (match) {
          next.hcp_id = match.id
          next.hcp_search = match.name
        } else {
          next.hcp_search = extracted.hcp_name
        }
      }

      // Only update fields that the LLM explicitly returned non-empty values for
      const overwrite = (key, val) => { if (val !== undefined && val !== '' && val !== null) next[key] = val }

      overwrite('attendees', extracted.attendees)
      overwrite('topics_discussed', extracted.topics_discussed)
      overwrite('materials_shared', extracted.materials_shared)
      overwrite('samples_distributed', extracted.samples_distributed)
      overwrite('outcomes', extracted.outcomes)
      overwrite('follow_up_actions', extracted.follow_up_actions)

      const snapped = snapSentiment(extracted.sentiment_score)
      if (snapped != null) next.sentiment_score = snapped

      if (extracted.interaction_type) {
        const mapped = TYPE_MAP[extracted.interaction_type.toLowerCase().replace(/ /g, '_')]
        if (mapped) next.interaction_type = mapped
      }

      return next
    })
  }

  const resetForm = () => setForm(defaultForm)

  return (
    <div className={styles.page}>
      <div className={styles.split}>
        <div className={styles.left}>
          <LogForm form={form} setForm={setForm} onReset={resetForm} />
        </div>
        <div className={styles.right}>
          <ChatPanel form={form} onFill={fillForm} />
        </div>
      </div>
    </div>
  )
}
