import abiralPhoto from './images/team/abiral-shrestha.jpg'
import danielPhoto from './images/team/daniel-olusheki.jpg'
import dharaaPhoto from './images/team/dharaa.jpg'
import jasminePhoto from './images/team/jasmine-mccray.jpg'
import jenniferPhoto from './images/team/jennifer-yamashita.jpg'
import karinaPhoto from './images/team/karina-villalobos-hernandez.jpg'
import sdhariPhoto from './images/team/sdhari-hardy.jpg'

// Photos go in images/team/ and are imported here.
const MEMBERS = [
  { name: 'Dharaa LNU', photo: dharaaPhoto },
  { name: 'Daniel Olusheki', photo: danielPhoto },
  { name: 'Karina Villalobos Hernandez', photo: karinaPhoto },
  { name: 'Jennifer Yamashita', photo: jenniferPhoto },
  { name: 'Abiral Shrestha', photo: abiralPhoto },
  { name: 'S’dhari Hardy', photo: sdhariPhoto },
  { name: 'Jasmine McCray', photo: jasminePhoto },
]

const SUPPORT = [
  { label: 'Challenge advisor', name: 'Megan McKenzie', detail: 'Solutions Architect, AWS' },
  { label: 'AI Studio coach', name: 'Julio Contreras', detail: null },
  { label: 'Program', name: 'Break Through Tech AI Studio', detail: 'AWS 1A Challenge Project' },
]

// "Karina Villalobos Hernandez" -> "KV" PLACEHOLDER
const initials = (name) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')

export default function Team() {
  return (
    <section className="home-section">
      <p className="home-eyebrow">Team</p>
      <h2 className="home-heading">Who built this</h2>

      <ul className="home-team">
        {MEMBERS.map((member) => (
          <li key={member.name} className="home-card home-member">
            {member.photo ? (
              <img className="home-photo" src={member.photo} alt={`Photo of ${member.name}`} loading="lazy" />
            ) : (
              <span className="home-photo home-photo-initials" aria-hidden="true">
                {initials(member.name)}
              </span>
            )}
            <strong>{member.name}</strong>
          </li>
        ))}
      </ul>

      <ul className="home-support">
        {SUPPORT.map((item) => (
          <li key={item.label} className="home-card">
            <span className="home-support-label">{item.label}</span>
            {item.name ? <strong>{item.name}</strong> : <span className="home-support-pending">Name coming soon</span>}
            {item.detail && <span className="home-support-detail">{item.detail}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}
