import { Link } from 'react-router-dom'
import styles from './NotFoundPage.module.css'

function NotFoundPage() {
  return (
    <div className={styles.page}>
      <h1>Page not found</h1>
      <Link to="/" className={styles.link}>
        Back to Expenses
      </Link>
    </div>
  )
}

export default NotFoundPage
