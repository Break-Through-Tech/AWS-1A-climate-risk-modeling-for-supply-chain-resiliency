import pacificImage from '../assets/pacific.jpg'

// The image is NASA's Blue Marble (public domain), cropped to the Pacific in a plain
// longitude/latitude grid, so a point's position is a straight line from its coordinates.
// It spans 115°E to 75°W across the date line, and 30°N to 30°S.
const WEST = 115
const EAST = 285 // 75°W, written as degrees east so the date line is not a jump
const NORTH = 30
const SOUTH = -30

// The map is drawn in a 10-units-per-degree box.
export const MAP_WIDTH = (EAST - WEST) * 10
export const MAP_HEIGHT = (NORTH - SOUTH) * 10

// Latitude/longitude (longitude −180 to 180) to map units.
export function project(lat, lon) {
  const east = lon < 0 ? lon + 360 : lon
  return { x: (east - WEST) * 10, y: (NORTH - lat) * 10 }
}

const LONGITUDES = [
  { lon: 140, label: '140°E' },
  { lon: 160, label: '160°E' },
  { lon: 180, label: '180°' },
  { lon: -160, label: '160°W' },
  { lon: -140, label: '140°W' },
  { lon: -120, label: '120°W' },
  { lon: -100, label: '100°W' },
]
const LATITUDES = [
  { lat: 10, label: '10°N' },
  { lat: 0, label: 'Equator' },
  { lat: -10, label: '10°S' },
]

// Land and ocean names. align: which side of the point the text sits on.
const PLACES = [
  { name: 'Philippines', lat: 13, lon: 123, align: 'center' },
  { name: 'Indonesia', lat: -4.5, lon: 121, align: 'center' },
  { name: 'New Guinea', lat: -5.5, lon: 141, align: 'center' },
  { name: 'Australia', lat: -23, lon: 134, align: 'center' },
  { name: 'Hawaiʻi', lat: 19.5, lon: -156.5, align: 'right' },
  { name: 'Mexico', lat: 24, lon: -104, align: 'center' },
  { name: 'Central America', lat: 12, lon: -86, align: 'left' },
  { name: 'South America', lat: -12, lon: -76.5, align: 'left' },
  { name: 'Pacific Ocean', lat: 22, lon: -175, align: 'center', ocean: true },
]

// Percent position, so HTML labels stay readable at any size.
const pct = (lat, lon) => {
  const { x, y } = project(lat, lon)
  return { left: `${(x / MAP_WIDTH) * 100}%`, top: `${(y / MAP_HEIGHT) * 100}%` }
}

// children: SVG elements placed with project(). overlay: optional HTML drawn on top (e.g. a popup).
export default function PacificMap({ children, overlay = null, label = 'Satellite map of the tropical Pacific Ocean' }) {
  return (
    <figure className="pacific-map">
      <img className="pacific-map-image" src={pacificImage} alt={label} />
      <svg className="pacific-map-layer" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden="true">
        {LONGITUDES.map(({ lon }) => {
          const { x } = project(0, lon)
          return <line key={lon} className="pacific-map-grid" x1={x} x2={x} y1={0} y2={MAP_HEIGHT} />
        })}
        {LATITUDES.map(({ lat }) => {
          const { y } = project(lat, 180)
          return (
            <line
              key={lat}
              className={lat === 0 ? 'pacific-map-grid pacific-map-equator' : 'pacific-map-grid'}
              x1={0}
              x2={MAP_WIDTH}
              y1={y}
              y2={y}
            />
          )
        })}
        {children}
      </svg>
      <div className="pacific-map-labels" aria-hidden="true">
        {LONGITUDES.map(({ lon, label: text }) => (
          <span key={lon} className="pacific-map-label pacific-map-label-lon" style={{ left: pct(0, lon).left }}>
            {text}
          </span>
        ))}
        {LATITUDES.map(({ lat, label: text }) => (
          <span key={lat} className="pacific-map-label pacific-map-label-lat" style={{ top: pct(lat, 0).top }}>
            {text}
          </span>
        ))}
        {PLACES.map((place) => (
          <span
            key={place.name}
            className={`pacific-map-place pacific-map-place-${place.align}${place.ocean ? ' pacific-map-ocean' : ''}`}
            style={pct(place.lat, place.lon)}
          >
            {place.name}
          </span>
        ))}
      </div>
      {overlay}
    </figure>
  )
}
