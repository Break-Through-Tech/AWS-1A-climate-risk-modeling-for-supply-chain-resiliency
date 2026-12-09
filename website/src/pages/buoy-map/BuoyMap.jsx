import { useEffect, useState } from 'react'
import PacificMap, { project } from '../../components/PacificMap.jsx'
import './buoy-map.css'

function useBuoySites() {
  const [state, setState] = useState({ data: null, error: null })
  useEffect(() => {
    let cancelled = false
    fetch(`${import.meta.env.BASE_URL}buoys/sites.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data) => !cancelled && setState({ data, error: null }))
      .catch((error) => !cancelled && setState({ data: null, error }))
    return () => {
      cancelled = true
    }
  }, [])
  return state
}

// How the data was split for the model. Dates are the first and last readings in each split.
const SPLITS = [
  { key: 'train', label: 'Training', from: 1980, to: 1993 },
  { key: 'val', label: 'Validation', from: 1994, to: 1996 },
  { key: 'test', label: 'Testing', from: 1997, to: 1998 },
]

// Popups shown on the map when the slider reaches that year.
const MILESTONES = {
  1980: {
    kind: 'train',
    when: 'March 1980',
    title: 'Training data starts',
    body: 'The first buoy starts reporting. The model learns from everything up to the end of 1993.',
  },
  1989: {
    kind: 'sensor',
    when: 'November 1989',
    title: 'Humidity sensors arrive',
    body: 'Buoys start measuring humidity. Before this, there are no humidity readings at all.',
    month: 11,
  },
  1993: {
    kind: 'train',
    when: 'December 1993',
    title: 'Training data ends',
    body: 'Almost 14 years of readings for the model to learn from.',
  },
  1994: {
    kind: 'val',
    when: 'January 1994',
    title: 'Validation data starts',
    body: 'The model never sees 1994–96 while learning. We use these years to tune it and pick the best version.',
  },
  1996: {
    kind: 'val',
    when: 'December 1996',
    title: 'Validation data ends',
  },
  1997: {
    kind: 'test',
    when: 'January 1997',
    title: 'Testing data starts',
    body: 'Kept locked away until the very end, for one final, honest score. It includes the huge 1997–98 El Niño.',
  },
  1998: {
    kind: 'test',
    when: 'June 1998',
    title: 'Testing data ends',
    body: 'The last readings in our dataset.',
  },
}

const SPLIT_LABEL = { train: 'Training', val: 'Validation', test: 'Testing', sensor: 'New sensor' }

function MilestonePopup({ year }) {
  const milestone = MILESTONES[year]
  if (!milestone) return null
  return (
    // key restarts the slide-in animation each time a new milestone appears.
    <div key={year} className={`buoy-popup buoy-popup-${milestone.kind}`} role="status">
      <span className="buoy-popup-tag">{SPLIT_LABEL[milestone.kind]}</span>
      <span className="buoy-popup-when">{milestone.when}</span>
      <strong className="buoy-popup-title">{milestone.title}</strong>
      {milestone.body && <p>{milestone.body}</p>}
    </div>
  )
}

function YearSlider({ year, firstYear, lastYear, onChange }) {
  const span = lastYear - firstYear
  // Position of a (possibly fractional) year along the track, in percent.
  const at = (y) => `${((y - firstYear) / span) * 100}%`
  return (
    <div className="buoy-slider">
      <strong className="buoy-slider-year">{year}</strong>
      <div className="buoy-slider-body">
        <input
          type="range"
          min={firstYear}
          max={lastYear}
          value={year}
          aria-label="Year"
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <div className="buoy-slider-marks">
          {Object.entries(MILESTONES)
            .filter(([, m]) => m.kind === 'sensor')
            .map(([y, m]) => (
              <button
                key={y}
                type="button"
                className="buoy-slider-mark"
                style={{ left: at(Number(y)) }}
                onClick={() => onChange(Number(y))}
                title={`${m.when}: ${m.title}`}
              >
                <span className="visually-hidden">{`${m.when}: ${m.title}`}</span>
              </button>
            ))}
        </div>
        <div className="buoy-slider-splits">
          {SPLITS.map((split) => (
            <button
              key={split.key}
              type="button"
              className={`buoy-split buoy-split-${split.key}`}
              style={{
                left: at(Math.max(firstYear, split.from - 0.5)),
                right: `calc(100% - ${at(Math.min(lastYear, split.to + 0.5))})`,
              }}
              onClick={() => onChange(split.from)}
            >
              <span className="buoy-split-label">{split.label}</span>
              <span className="buoy-split-years">
                {split.from}–{String(split.to).slice(2)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// "reporting", "new" (first reading this year) or "waiting" (not deployed yet / not reporting).
function buoyStatus(site, year) {
  if (!site.years.includes(year)) return 'waiting'
  return Number(site.first.slice(0, 4)) === year ? 'new' : 'reporting'
}

export default function BuoyMap() {
  const { data, error } = useBuoySites()
  const [year, setYear] = useState(1991)

  if (error) {
    return (
      <section className="section">
        <h1>Where the buoys were</h1>
        <p className="lead">The buoy data could not be loaded ({error.message}). Run scripts/export_buoy_sites.py and reload.</p>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="section">
        <h1>Where the buoys were</h1>
        <p className="lead">Loading buoys…</p>
      </section>
    )
  }

  const [firstYear, lastYear] = data.years

  return (
    <section className="section buoy-page">
      <h1>Where the buoys were</h1>
      <p className="lead">
        Watch the TAO array grow, from {firstYear}–{lastYear}.
      </p>

      <PacificMap
        label={`Satellite map of the tropical Pacific with ${data.sites.length} buoy locations`}
        overlay={<MilestonePopup year={year} />}
      >
        {data.sites.map((site) => {
          const { x, y } = project(site.lat, site.lon)
          const status = buoyStatus(site, year)
          return (
            <g key={site.id} className={`buoy-dot buoy-${status}`} transform={`translate(${x} ${y})`}>
              {status === 'new' && <circle className="buoy-ring" r="9" />}
              <circle className="buoy-core" r="9" />
            </g>
          )
        })}
      </PacificMap>

      <YearSlider year={year} firstYear={firstYear} lastYear={lastYear} onChange={setYear} />

      <p className="buoy-credit">
        Map: NASA Earth Observatory, Blue Marble. Dots show each buoy’s planned mooring position.
      </p>
    </section>
  )
}
