import { useState } from 'react'
import Crossfade from '../components/Crossfade.tsx'
import { education } from '../content/education.ts'
import type { EducationEntry, ResultTable } from '../content/education.ts'
import './Education.css'

type SwitchProps = {
  label: string
  options: string[]
  selected: number
  onSelect: (index: number) => void
  large?: boolean
}

function Switch({ label, options, selected, onSelect, large }: SwitchProps) {
  return (
    <div className={large ? 'education-switch is-large' : 'education-switch'} role="group" aria-label={label}>
      {options.map((option, index) => (
        <button
          key={option}
          type="button"
          className="ink-underline"
          aria-pressed={index === selected}
          data-umami-event={`Education: ${option}`}
          onClick={() => onSelect(index)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

function Results({ table }: { table: ResultTable }) {
  // Tables without marks read as a simple index of codes and titles
  const isIndex = table.rows.every((row) => !row.mark && !row.note)

  if (isIndex) {
    return (
      <div className="result-table is-index">
        <ul className="result-rows index-rows" aria-label={table.heading}>
          {table.rows.map((row) => (
            <li key={row.name} className="index-row">
              <span className="index-code">
                {row.name}
                {row.subtitle ? <span className="result-leader" aria-hidden="true" /> : null}
              </span>
              <span className="index-title">{row.subtitle}</span>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  // Leave out the note column when no row in the table has one
  const hasNotes = table.rows.some((row) => row.note)

  return (
    <div className="result-table">
      {table.hideHeading ? null : <h3 className="result-heading">{table.heading}</h3>}
      <ul
        className={hasNotes ? 'result-rows has-notes' : 'result-rows'}
        aria-label={table.hideHeading ? table.heading : undefined}
      >
        {table.rows.map((row) => (
          <li key={row.name} className={row.emphasis ? 'result-row is-emphasis' : 'result-row'}>
            <span className="result-name">
              <span>{row.name}</span>
            </span>
            <span className="result-mark">{row.mark}</span>
            {hasNotes ? (
              <span className={row.distinction ? 'result-note is-distinction' : 'result-note'}>
                {row.note}
              </span>
            ) : null}
            {row.subtitle ? <span className="result-subtitle">{row.subtitle}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Entry({ entry }: { entry: EducationEntry }) {
  const [viewIndex, setViewIndex] = useState(0)
  const view = entry.views[viewIndex]

  return (
    <section className="education-entry">
      <div className="education-dates">{entry.dates}</div>
      <div className="education-detail">
        <div className="education-heading">
          <h2 className="education-title">{entry.title}</h2>
          {entry.honour ? <span className="education-honour">{entry.honour}</span> : null}
          <p className="education-place">{entry.place}</p>
        </div>
        {entry.notes.map((note) => (
          <p key={note} className="education-note">
            {note}
          </p>
        ))}
        <div className={entry.alignToTabs ? 'education-views is-aligned' : 'education-views'}>
          {entry.views.length > 1 ? (
            <Switch
              label={`${entry.stage} results`}
              options={entry.views.map((option) => option.label)}
              selected={viewIndex}
              onSelect={setViewIndex}
            />
          ) : null}
          <Crossfade id={view.label} index={viewIndex} slide>
            <div className="result-tables">
              {view.tables.map((table) => (
                <Results key={table.heading} table={table} />
              ))}
            </div>
          </Crossfade>
        </div>
      </div>
    </section>
  )
}

function Education() {
  const [stageIndex, setStageIndex] = useState(0)
  const entry = education[stageIndex]

  return (
    <>
      <Switch
        label="Stage of study"
        options={education.map((option) => option.stage)}
        selected={stageIndex}
        onSelect={setStageIndex}
        large
      />
      <Crossfade id={entry.stage}>
        <Entry entry={entry} />
      </Crossfade>
    </>
  )
}

export default Education
