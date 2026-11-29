import { TIERS, TIER_STYLE } from '../../lib/tiers.jsx'
import star from './images/star.png'

const TERMS = [
  { term: 'Buoy', body: 'A floating sensor station anchored to the sea floor, ours are part of NOAA’s TAO array.' },
  { term: 'Sea surface temperature', body: 'How warm the top layer of the ocean is, in °C.' },
  {
    term: 'Anomaly',
    body: 'How far a reading is from normal for that spot and month. +1.2 °C means 1.2 degrees warmer than usual.',
  },
  { term: 'Trade winds', body: 'Steady east-to-west winds near the equator. When they weaken, El Niño can start.' },
  { term: 'Forecast horizon', body: 'How far into the future a forecast looks, ours looks three months ahead.' },
  {
    term: 'Baseline',
    body: 'The simplest possible forecast: assume nothing changes in three months. Our model has to beat it to be useful.',
  },
]

const SCALE_MIN = -2.5
const SCALE_MAX = 2.5
const CUTOFFS = [-1.5, -0.5, 0.5, 1.5]
const EXAMPLE = 1.2
const percent = (value) => `${((value - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100}%`

const TIER_DETAILS = {
  'Extreme Cool': { range: '−1.5 °C or below', meaning: 'Strong La Niña-like cooling' },
  'Moderate Cool': { range: '−1.5 to −0.5 °C', meaning: 'La Niña-like cooling' },
  Neutral: { range: '−0.5 to +0.5 °C', meaning: 'Close to normal' },
  'Moderate Warm': { range: '+0.5 to +1.5 °C', meaning: 'El Niño-like warming' },
  'Extreme Warm': { range: '+1.5 °C or above', meaning: 'Strong El Niño-like warming' },
}

// Blend smoothly between tier colors, with each color centered in its fifth of the bar.
const GRADIENT = `linear-gradient(90deg, ${TIERS.map((tier, i) => `${TIER_STYLE[tier].bg} ${i * 20 + 10}%`).join(', ')})`

function TierScale() {
  return (
    <div className="home-scale">
      <div className="home-scale-example" style={{ left: percent(EXAMPLE) }}>
        Example: +1.2 °C
      </div>
      <div className="home-scale-bar" style={{ background: GRADIENT }}>
        {CUTOFFS.map((cutoff) => (
          <span key={cutoff} className="home-scale-cut" style={{ left: percent(cutoff) }} />
        ))}
        <span className="home-scale-marker" style={{ left: percent(EXAMPLE) }} />
      </div>
      <div className="home-scale-ticks">
        <span className="home-scale-end">← Colder than normal</span>
        {CUTOFFS.map((cutoff) => (
          <span key={cutoff} className="home-scale-tick" style={{ left: percent(cutoff) }}>
            {cutoff > 0 ? '+' : '−'}
            {Math.abs(cutoff)}
          </span>
        ))}
        <span className="home-scale-end home-scale-end-right">Warmer than normal →</span>
      </div>
    </div>
  )
}

export default function KeyTerms() {
  return (
    <section className="home-section">
      <p className="home-eyebrow">Key terms</p>
      <h2 className="home-heading">Words you’ll see on this site</h2>

      <div className="home-terms">
        {TERMS.map((item) => (
          <article key={item.term} className="home-card home-term">
            <h3 className="home-term-title">
              <img src={star} alt="" width="22" height="21" />
              {item.term}
            </h3>
            <p>{item.body}</p>
          </article>
        ))}
      </div>

      <div className="home-card home-tiers">
        <h3 className="home-tiers-title">How we labeled each reading</h3>
        <p className="home-tiers-intro">
          Every buoy reading gets one of these five labels based on its anomaly.
        </p>
        <TierScale />
        <ol className="home-tier-list">
          {TIERS.map((tier) => (
            <li key={tier} style={{ '--tier': TIER_STYLE[tier].bg }}>
              <strong>{tier}</strong>
              <span className="home-tier-range">{TIER_DETAILS[tier].range}</span>
              <span className="home-tier-meaning">{TIER_DETAILS[tier].meaning}</span>
            </li>
          ))}
        </ol>
        <p className="home-tiers-note">
          <a
            href="https://www.climate.gov/news-features/understanding-climate/climate-variability-oceanic-nino-index"
            target="_blank"
            rel="noreferrer"
          >
            NOAA ↗
          </a>{' '}
          calls 0.5 °C warmer El Niño and 0.5 °C cooler La Niña.{' '}
          <a
            href="https://www.mrcc.purdue.edu/index.php/climate_watch/special_topics/enso-indices-and-past-events"
            target="_blank"
            rel="noreferrer"
          >
            1.5 °C or more is strong ↗
          </a>
          .
        </p>
      </div>
    </section>
  )
}
