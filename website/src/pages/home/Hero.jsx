import { Link } from 'react-router-dom'
import buoyPhoto from './images/tao-buoy.jpg'

// The site uses hash URLs (/#/forecast), so an in-page link like href="#basics" would change
// the page instead of scrolling. Scroll to the next section with JavaScript instead.
const scrollToBasics = () => document.getElementById('basics')?.scrollIntoView({ behavior: 'smooth' })

export default function Hero() {
  return (
    <section className="home-hero">
      <div className="home-hero-text">
        <p className="home-eyebrow">Break Through Tech × AWS · Fall 2026</p>
        <h1 className="home-title">Can ocean buoys warn us about El Niño and La Niña three months early?</h1>
        <p className="home-subtitle">
          Floating sensors in the Pacific Ocean have recorded the water, air and wind every day since 1980. We used 18 years
          of those readings to train a model that predicts unusual ocean warming or cooling three months ahead, so
          businesses have time to prepare before weather disrupts farms, ports and shipping.
        </p>
        <div className="home-actions">
          <button type="button" className="button button-primary" onClick={scrollToBasics}>
            Start with the basics
          </button>
          <Link className="button button-secondary" to="/forecast">
            Try the forecast
          </Link>
        </div>
      </div>

      <figure className="home-hero-image">
        <img
          src={buoyPhoto}
          alt="Crew in orange safety vests on the deck of a NOAA ship lower an orange-and-white TAO buoy toward the Pacific Ocean."
          width="620"
          height="465"
        />
        <figcaption>
          A TAO buoy, like the ones in our data, going into the Pacific.
          <span className="home-photo-credit">
            Photo:{' '}
            <a
              href="https://www.climate.gov/news-features/blogs/enso/dearest-tao-love-letter-marine-based-observations"
              target="_blank"
              rel="noreferrer"
            >
              NOAA, via Climate.gov
            </a>
          </span>
        </figcaption>
      </figure>
    </section>
  )
}
