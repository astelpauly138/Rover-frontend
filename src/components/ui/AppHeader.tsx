import { glassStyle } from '../../styles/glass';
import logoImg from '../../assets/LogoName.png';

export function AppHeader() {
  return (
    <div className="flex justify-center items-center py-3">
      <div className="flex items-center px-5 py-1.5" style={glassStyle}>
        <img src={logoImg} alt="Rover IQ" className="h-[25px]" />
      </div>
    </div>
  );
}
