import type { ReactNode } from 'react'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  message: string
  children?: ReactNode // the action (a link or button)
}

function EmptyState({ message, children }: EmptyStateProps) {
  return (
    <div className={styles.box}>
      <p className={styles.message}>{message}</p>
      {children}
    </div>
  )
}

export default EmptyState
