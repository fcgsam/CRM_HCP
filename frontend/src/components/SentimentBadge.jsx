import styles from './SentimentBadge.module.css'

export default function SentimentBadge({ score }) {
  if (score == null) return null
  const label = score >= 0.7 ? 'Positive' : score >= 0.4 ? 'Neutral' : 'Negative'
  const cls = score >= 0.7 ? styles.positive : score >= 0.4 ? styles.neutral : styles.negative
  const pct = Math.round(score * 100)
  return (
    <div className={`${styles.badge} ${cls}`}>
      <div className={styles.label}>{label}</div>
      <div className={styles.bar}>
        <div className={styles.fill} style={{ width: `${pct}%` }} />
      </div>
      <div className={styles.pct}>{pct}%</div>
    </div>
  )
}
