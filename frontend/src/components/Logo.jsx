import { Link } from 'react-router-dom';

export default function Logo({ light = false, to = '/', compact = false, className = 'h-11' }) {
  const file = `${compact ? 'logo-mark' : 'logo'}${light ? '-light' : ''}.png`;
  return (
    <Link to={to} className="flex shrink-0 items-center" aria-label="ProMech Solutions home">
      <img src={`/${file}`} alt="ProMech Solutions - Secure Your Space" className={`${className} w-auto select-none`} draggable="false" />
    </Link>
  );
}
