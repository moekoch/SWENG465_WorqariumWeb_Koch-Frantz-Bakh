import sandDollar from '../assets/ui/sandDollar.svg'

// the sand dollar used for coins everywhere (decorative: always next to a number)
function CoinIcon({ size = 18, className = '' }) {
  return <img src={sandDollar} width={size} height={size} alt="" aria-hidden="true" className={`coin-icon ${className}`} />
}

export default CoinIcon
