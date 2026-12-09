import Basics from './Basics.jsx'
import Hero from './Hero.jsx'
import KeyTerms from './KeyTerms.jsx'
import SiteRoute from './SiteRoute.jsx'
import Steps from './Steps.jsx'
import Team from './Team.jsx'
import './home.css'

export default function Home() {
  return (
    <>
      <Hero />
      <Steps />
      <Basics />
      <KeyTerms />
      <SiteRoute />
      <Team />
    </>
  )
}
