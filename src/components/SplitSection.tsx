import { useId } from 'react'
import type { ReactNode } from 'react'
import type { Member } from '../domain/types'
import type {
  ExpenseFormErrors,
  ExpenseFormValues,
  SplitType,
} from '../domain/validation'
import FormField from './FormField'
import styles from './SplitSection.module.css'

interface SplitSectionProps {
  values: ExpenseFormValues
  members: Member[]
  errors: ExpenseFormErrors
  onSplitTypeChange: (type: SplitType) => void
  onToggleMember: (memberId: string) => void
  onShareChange: (
    type: 'exact' | 'percent',
    memberId: string,
    text: string,
  ) => void
}

const SPLIT_OPTIONS: { type: SplitType; label: string }[] = [
  { type: 'equal', label: 'Equally' },
  { type: 'exact', label: 'Exact amounts' },
  { type: 'percent', label: 'Percentages' },
]

function SplitSection({
  values,
  members,
  errors,
  onSplitTypeChange,
  onToggleMember,
  onShareChange,
}: SplitSectionProps) {
  const prefix = useId()
  // The id only exists when the message is actually rendered, so
  // aria-describedby never points at nothing.
  const splitErrorId = errors.split ? `${prefix}-split-error` : undefined

  // A section-level error has no input of its own, so the FIRST input of
  // the section is marked invalid; that is where focus goes after Save.
  function renderEqual(): ReactNode {
    return (
      <fieldset className={styles.group} aria-describedby={splitErrorId}>
        <legend>Split equally between</legend>
        <div className={styles.memberGrid}>
          {members.map((member, index) => (
            <label key={member.id} className={styles.choice}>
              <input
                type="checkbox"
                checked={values.equalMemberIds.includes(member.id)}
                onChange={() => onToggleMember(member.id)}
                aria-invalid={index === 0 && splitErrorId ? 'true' : undefined}
                aria-describedby={index === 0 ? splitErrorId : undefined}
              />
              {member.name}
            </label>
          ))}
        </div>
      </fieldset>
    )
  }

  function renderShares(type: 'exact' | 'percent'): ReactNode {
    const texts = type === 'exact' ? values.exactShares : values.percentShares
    const legend =
      type === 'exact'
        ? 'Amount for each member (₹)'
        : 'Percentage for each member (%)'

    return (
      <fieldset className={styles.group} aria-describedby={splitErrorId}>
        <legend>{legend}</legend>
        <div className={styles.memberGrid}>
          {members.map((member, index) => {
            const marksSplitError = index === 0 && splitErrorId !== undefined
            return (
              <FormField
                key={member.id}
                id={`${prefix}-${type}-${member.id}`}
                label={member.name}
                error={errors.shareErrors?.[member.id]}
              >
                {(control) => (
                  <input
                    {...control}
                    type="text"
                    inputMode="decimal"
                    value={texts[member.id] ?? ''}
                    onChange={(event) =>
                      onShareChange(type, member.id, event.target.value)
                    }
                    aria-invalid={
                      marksSplitError ? 'true' : control['aria-invalid']
                    }
                    aria-describedby={
                      [
                        control['aria-describedby'],
                        marksSplitError ? splitErrorId : undefined,
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                  />
                )}
              </FormField>
            )
          })}
        </div>
      </fieldset>
    )
  }

  return (
    <fieldset className={styles.section}>
      <legend>Split</legend>

      <div className={styles.radios}>
        {SPLIT_OPTIONS.map((option) => (
          <label key={option.type} className={styles.segment}>
            <input
              type="radio"
              name={`${prefix}-split-type`}
              checked={values.splitType === option.type}
              onChange={() => onSplitTypeChange(option.type)}
            />
            {option.label}
          </label>
        ))}
      </div>

      {values.splitType === 'equal' && renderEqual()}
      {values.splitType === 'exact' && renderShares('exact')}
      {values.splitType === 'percent' && renderShares('percent')}

      {errors.split && (
        <p id={splitErrorId} className={styles.error}>
          <span className="visually-hidden">Error: </span>
          {errors.split}
        </p>
      )}
    </fieldset>
  )
}

export default SplitSection
