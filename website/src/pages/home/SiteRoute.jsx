import { Link } from 'react-router-dom'

const STOPS = [
  {
    page: 'Home',
    title: 'Learn the basics',
    body: 'You just covered what you need to follow the rest.',
    to: null,
  },
  {
    page: 'Buoy map',
    title: 'See where the buoys are',
    body: 'Press Play to watch buoys appear from 1980 to 1998. Click any dot to see where that buoy actually floated.',
    to: '/buoy-map',
    link: 'Open the map',
  },
  {
    page: 'EDA',
    title: 'Explore the data',
    body: 'Five charts that shaped our model, from El Niño spikes to how long the ocean “remembers” a warm spell.',
    to: '/eda',
    link: 'See the charts',
  },
  {
    page: 'Forecast',
    title: 'Run the model yourself',
    body: 'Pick a buoy and a month, press Run forecast, and see what the model predicted, why, and whether it was right.',
    to: '/forecast',
    link: 'Try the forecast',
  },
  {
    page: 'Results',
    title: 'See how the models did',
    body: 'Compare every model we tried against the simple baseline, by risk tier and by region.',
    to: '/results',
    link: 'See the results',
  },
]

export default function SiteRoute() {
  return (
    <section className="home-section">
      <div className="home-route">
        <p className="home-eyebrow">How to use this site</p>
        <h2 className="home-heading">Your route through the site</h2>
        <ol className="home-route-stops">
          {STOPS.map((stop, i) => (
            <li key={stop.page} className={stop.to ? undefined : 'home-route-current'}>
              <p className="home-route-page">
                {String(i + 1).padStart(2, '0')} · {stop.page}
              </p>
              {!stop.to && <span className="home-route-done">✓ Done!</span>}
              <h3>{stop.title}</h3>
              <p className="home-route-body">{stop.body}</p>
              {stop.to && (
                <Link className="home-route-link" to={stop.to}>
                  {stop.link} →
                </Link>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
