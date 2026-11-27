import { useId } from 'react'
import type { ChangeEvent } from 'react'
import { CATEGORIES, isCategory } from '../domain/types'
import type { Category } from '../domain/types'
import styles from './CategoryFilter.module.css'

interface CategoryFilterProps {
  value: Category | 'all'
  onChange: (value: Category | 'all') => void
}

function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  const selectId = useId()

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value
    onChange(isCategory(next) ? next : 'all')
  }

  return (
    <div className={styles.filter}>
      <label htmlFor={selectId}>Category</label>
      <select
        id={selectId}
        value={value}
        onChange={handleChange}
        className={styles.select}
      >
        <option value="all">All categories</option>
        {CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
    </div>
  )
}

export default CategoryFilter
