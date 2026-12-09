import './AmbientLight.css'

// Warm and cool light spots that sit on top of each room's artwork, as fractions
// (0 to 1) of that room's background image. They "breathe" slowly; with reduced
// motion on they simply stay lit.
const GLOWS = {
  map: [
    { x: 0.52, y: 0.31, size: 0.07, tone: 'warm' }, // lamp inside Your Tank
    { x: 0.75, y: 0.25, size: 0.05, tone: 'warm', delay: 1.8 }, // arcade star
  ],
  tank: [
    { x: 0.31, y: 0.36, size: 0.3, tone: 'warm' }, // standing lamp
    { x: 0.475, y: 0.28, size: 0.32, tone: 'cool', delay: 2.4 }, // porthole
  ],
  library: [
    { x: 0.24, y: 0.285, size: 0.08, tone: 'warm' },
    { x: 0.433, y: 0.35, size: 0.08, tone: 'warm', delay: 1.3 },
    { x: 0.56, y: 0.285, size: 0.08, tone: 'warm', delay: 2.6 },
    { x: 0.425, y: 0.53, size: 0.06, tone: 'warm', delay: 0.7 },
    { x: 0.593, y: 0.53, size: 0.06, tone: 'warm', delay: 3.1 },
  ],
  games: [],
}

// Soft light shafts, a slow caustic shimmer and the room's lamp glows.
// Purely decorative, so screen readers skip it and it never takes clicks.
function AmbientLight({ room, rays = true }) {
  return (
    <div className={`ambient-light ambient-light-${room}`} aria-hidden="true">
      {rays && (
        <>
          <span className="ambient-ray ambient-ray-a" />
          <span className="ambient-ray ambient-ray-b" />
          <span className="ambient-ray ambient-ray-c" />
        </>
      )}
      <span className="ambient-caustics" />
      {(GLOWS[room] ?? []).map((glow, index) => (
        <span
          key={index}
          className={`ambient-glow is-${glow.tone}`}
          style={{
            left: `${glow.x * 100}%`,
            top: `${glow.y * 100}%`,
            width: `${glow.size * 100}%`,
            animationDelay: `${-(glow.delay ?? 0)}s`,
          }}
        />
      ))}
    </div>
  )
}

export default AmbientLight
