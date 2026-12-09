import elNinoImage from './images/el-nino.jpg'
import laNinaImage from './images/la-nina.jpg'
import normalImage from './images/normal.jpg'

// Public domain (NOAA). Diagrams by Fiona Martin for NOAA Climate.gov.
const CLIMATE_GOV = {
  text: 'NOAA Climate.gov',
  href: 'https://www.climate.gov/news-features/blogs/enso/walker-circulation-ensos-atmospheric-buddy',
}

const STATES = [
  {
    key: 'normal',
    kicker: 'The usual state',
    title: 'Normal',
    often: 'About half of all years',
    body: 'The trade winds blow steadily east to west, from South America toward Asia, pushing warm water west to Asia. Cooler water rises from the deep ocean near South America to replace it.',
    effects: [
      'Warm water near Indonesia and Australia brings their usual rainy seasons',
      'Cold, nutrient-rich water off Peru feeds one of the world’s largest fisheries',
      'Weather around the world follows its usual seasonal patterns',
    ],
    business:
      'This is the baseline supply chains are built around. Knowing it will hold for the next three months is useful since companies can skip costly precautions such as rerouting shipments.',
    labels: [{ text: 'Neutral', tone: 'neutral' }],
    image: {
      src: normalImage,
      alt: 'NOAA diagram of the Walker circulation in neutral conditions: air rises in storm clouds over the western Pacific near Indonesia, flows east high up, sinks over the eastern Pacific, and returns west along the surface as the trade winds.',
      caption: 'Air rises over the warm western Pacific and sinks in the cooler east, pushing trade winds west.',
      credit: CLIMATE_GOV,
    },
  },
  {
    key: 'elnino',
    kicker: 'The warm phase',
    title: 'El Niño',
    often: 'Every 2–7 years, usually lasting 9–12 months',
    body: 'The trade winds, which normally blow east to west from South America toward Asia, weaken and can even reverse. Warm water that usually piles up near Asia spreads east across the Pacific toward South America, shifting where rain falls around the world.',
    effects: [
      'Heavy rain and floods in Peru and Ecuador',
      'Drought in Indonesia and Australia',
      'Milder winters in Canada and the northern U.S.',
      'Fewer Atlantic hurricanes',
    ],
    business: (
      <>
        Drought can cut palm oil, wheat harvests, and can collapse Peru’s anchovy catch that is used for fish feed. In 2023,
        a drought made worse by El Niño drained the lakes that feed the Panama Canal,{' '}
        <a
          href="https://www.carbonbrief.org/drought-behind-panama-canals-2023-shipping-disruption-unlikely-without-el-nino/"
          target="_blank"
          rel="noreferrer"
        >
          cutting daily ship crossings by about half ↗
        </a>
        .
      </>
    ),
    labels: [
      { text: 'Moderate Warm', tone: 'warm' },
      { text: 'Extreme Warm', tone: 'warm-strong' },
    ],
    image: {
      src: elNinoImage,
      alt: 'NOAA diagram of the Walker circulation during El Niño: the rising air and storm clouds shift east to the central Pacific, air sinks over Indonesia, and warmer-than-normal water (orange) stretches along the equator.',
      caption: 'Rising air and rain shift east to the central Pacific, following the warmer-than-normal water (orange).',
      credit: CLIMATE_GOV,
    },
  },
  {
    key: 'lanina',
    kicker: 'The cool phase',
    title: 'La Niña',
    often: 'Often follows El Niño, and can last 1–3 years',
    body: 'This is the opposite of El Niño. The trade winds, which blow east to west from South America toward Asia, grow even stronger and push cold water farther west across the Pacific. Places that get extra rain during El Niño often get drought instead and the other way around.',
    effects: [
      'Drought across the southern U.S. and Argentina',
      'Floods in Australia and Indonesia',
      'Colder, wetter winters in the Pacific Northwest',
      'More Atlantic hurricanes',
    ],
    business:
      'Drought can shrink soybean and corn harvests in Argentina and the U.S., and busier hurricane seasons can shut Gulf Coast ports and refineries.',
    labels: [
      { text: 'Moderate Cool', tone: 'cool' },
      { text: 'Extreme Cool', tone: 'cool-strong' },
    ],
    image: {
      src: laNinaImage,
      alt: 'NOAA diagram of the Walker circulation during La Niña: a stronger loop with air rising over Indonesia and sinking over the eastern Pacific, and cooler-than-normal water (blue-green) along the equator.',
      caption: 'The usual loop grows stronger and the central Pacific turns cooler than normal (blue-green).',
      credit: CLIMATE_GOV,
    },
  },
]

function StateImage({ image, title }) {
  if (!image) {
    return (
      <div className="home-state-placeholder" role="img" aria-label={`Image of ${title} conditions (coming soon)`}>
        Image coming soon
      </div>
    )
  }
  return (
    <figure className="home-state-figure">
      <img src={image.src} alt={image.alt} loading="lazy" />
      <figcaption>
        {image.caption}
        {image.credit && (
          <span className="home-photo-credit">
            Image:{' '}
            <a href={image.credit.href} target="_blank" rel="noreferrer">
              {image.credit.text}
            </a>
          </span>
        )}
      </figcaption>
    </figure>
  )
}

function Labels({ labels }) {
  return (
    <p className="home-labels">
      {labels.length > 1 ? 'Our model’s labels: ' : 'Our model’s label: '}
      {labels.map((label, i) => (
        <span key={label.text}>
          {i > 0 && ' or '}
          <strong className={`home-label-${label.tone}`}>{label.text}</strong>
        </span>
      ))}
    </p>
  )
}

export default function Basics() {
  return (
    <section id="basics" className="home-section">
      <p className="home-eyebrow">The basics</p>
      <h2 className="home-heading">What is an El Niño and La Niña?</h2>
      <p className="home-intro">
        The Pacific Ocean near the equator switches between three states every few years. Each one is driven by changes in the trade
        winds which are steady winds that blow from east to west.
      </p>
      <p className="home-video-note">
        <strong>Prefer a video?</strong>{' '}
        <a href="https://www.youtube.com/watch?v=qMlmEuMlD9s" target="_blank" rel="noreferrer">
          Watch a short explainer on YouTube ↗
        </a>
      </p>

      <div className="home-states">
        {STATES.map((state, i) => (
          <article key={state.key} className={`home-state${i % 2 === 1 ? ' home-state-flip' : ''}`}>
            <StateImage image={state.image} title={state.title} />
            <div className="home-state-text">
              <p className={`home-state-kicker home-tone-${state.key}`}>{state.kicker}</p>
              <h3 className={`home-state-title home-tone-${state.key}`}>{state.title}</h3>
              <p className="home-state-often">{state.often}</p>
              <p className="home-state-body">{state.body}</p>
              <p className="home-mini-heading">Effects on weather</p>
              <ul className={`home-effects home-effects-${state.key}`}>
                {state.effects.map((effect) => (
                  <li key={effect}>{effect}</li>
                ))}
              </ul>
              <div className="home-business">
                <span className="home-mini-heading">Why businesses care</span>
                <p>{state.business}</p>
              </div>
              <Labels labels={state.labels} />
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
