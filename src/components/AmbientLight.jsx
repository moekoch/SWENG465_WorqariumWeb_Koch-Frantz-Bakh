import './AmbientLight.css'

// Warm and cool light spots that sit on top of each room's artwork, as fractions
// (0 to 1) of that room's background image. They "breathe" slowly; with reduced
// motion on they simply stay lit.
const GLOWS = {
  map: [
    { x: 0.215, y: 0.258, size: 0.05, tone: 'warm', delay: 0.9 }, // light on top of the Library dome
    { x: 0.522, y: 0.37, size: 0.07, tone: 'warm' }, // lamp inside Your Tank
    { x: 0.81, y: 0.245, size: 0.05, tone: 'warm', delay: 1.8 }, // arcade star
  ],
  tank: [
    { x: 0.31, y: 0.31, size: 0.18, tone: 'warm' }, // standing lamp
    { x: 0.5, y: 0.29, size: 0.3, tone: 'cool', delay: 2.4 }, // porthole
  ],
  library: [
    // the six hanging lamps, then the lamp on the reading table (libraryBackground.png, 2000 x 900)
    { x: 0.1, y: 0.167, size: 0.07, tone: 'warm' },
    { x: 0.295, y: 0.189, size: 0.07, tone: 'warm', delay: 1.3 },
    { x: 0.41, y: 0.278, size: 0.07, tone: 'warm', delay: 2.6 },
    { x: 0.59, y: 0.278, size: 0.07, tone: 'warm', delay: 0.7 },
    { x: 0.705, y: 0.189, size: 0.07, tone: 'warm', delay: 3.1 },
    { x: 0.9, y: 0.167, size: 0.07, tone: 'warm', delay: 1.9 },
    { x: 0.575, y: 0.69, size: 0.06, tone: 'warm', delay: 2.2 },
  ],
  games: [
    // the three pearl lamps
    { x: 0.105, y: 0.21, size: 0.07, tone: 'warm' },
    { x: 0.5, y: 0.167, size: 0.07, tone: 'warm', delay: 1.6 },
    { x: 0.895, y: 0.21, size: 0.07, tone: 'warm', delay: 3 },
  ],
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
