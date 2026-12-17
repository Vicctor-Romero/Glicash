import Svg, { Path } from 'react-native-svg';

/** Flecha hacia arriba a la derecha (entrada) o hacia abajo a la derecha (salida). */
export function Flecha({ tipo, color, lado = 12 }: { tipo: 'entrada' | 'salida'; color: string; lado?: number }) {
  return (
    <Svg width={lado} height={lado} viewBox="0 0 12 12">
      <Path
        d={tipo === 'entrada' ? 'M1.5,10.5L10.5,1.5M3,1.5H10.5V9' : 'M1.5,1.5L10.5,10.5M3,10.5H10.5V3'}
        stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round"
      />
    </Svg>
  );
}
