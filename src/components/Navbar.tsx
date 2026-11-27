import { NavLink } from 'react-router-dom'
import styles from './Navbar.module.css'

// NavLink passes `isActive` so we can mark the current page.
// CSS Module classes are typed `string | undefined`, so we drop the
// missing ones and join the rest.
function linkClassName({ isActive }: { isActive: boolean }): string {
  return [styles.link, isActive ? styles.active : undefined]
    .filter(Boolean)
    .join(' ')
}

function Navbar() {
  return (
    <nav aria-label="Main" className={styles.nav}>
      <div className={styles.inner}>
        <span className={styles.brand}>Trip Splitter</span>
        <ul className={styles.links}>
          <li>
            {/* `end`: only active on exactly "/", not on every page. */}
            <NavLink to="/" end className={linkClassName}>
              Expenses
            </NavLink>
          </li>
          <li>
            <NavLink to="/expenses/new" className={linkClassName}>
              Add expense
            </NavLink>
          </li>
        </ul>
      </div>
    </nav>
  )
}

export default Navbar
