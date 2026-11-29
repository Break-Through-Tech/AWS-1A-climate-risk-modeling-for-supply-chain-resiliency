import { Link } from 'react-router-dom'
import buoyPhoto from './images/buoy-noaa.jpg'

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
          alt="A yellow NOAA weather buoy with solar panels and wind sensors floating in the open ocean."
          width="563"
          height="700"
        />
        <figcaption>
          A NOAA buoy measuring the ocean and air.
          <span className="home-photo-credit">
            Photo:{' '}
            <a href="https://www.ndbc.noaa.gov/station_page.php?station=46026" target="_blank" rel="noreferrer">
              NOAA National Data Buoy Center
            </a>
          </span>
        </figcaption>
      </figure>
    </section>
  )
}
