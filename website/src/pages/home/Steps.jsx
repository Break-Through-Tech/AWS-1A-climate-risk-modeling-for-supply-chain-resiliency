const STEPS = [
  {
    title: 'Buoys read the ocean',
    body: 'About 70 buoys near the equator record water temperature, air temperature, wind and humidity every day.',
  },
  {
    title: 'Spot what’s unusual',
    body: 'We compare each reading to what’s normal for that spot and month, then sort it into one of five risk tiers.',
  },
  {
    title: 'A model looks ahead',
    body: 'A machine learning model uses today’s readings to predict each buoy’s risk tier three months from now.',
  },
  {
    title: 'Businesses get time',
    body: 'Three months is enough to reroute shipments, stock up on supplies, or plan around a bad harvest.',
  },
]

export default function Steps() {
  return (
    <section className="home-section">
      <p className="home-eyebrow">The project in four steps</p>
      <h2 className="home-heading">From a buoy reading to an early warning</h2>
      <ol className="home-steps">
        {STEPS.map((step, i) => (
          <li key={step.title} className="home-card">
            <span className="home-step-number">{i + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            {i < STEPS.length - 1 && (
              <svg className="home-step-arrow" viewBox="0 0 960 931" aria-hidden="true">
                <polygon points="0,219 411,219 411,0 960,465 411,931 411,715 0,715" />
              </svg>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
