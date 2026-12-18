import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, PanResponder, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { animar } from './animar';
import { trazo } from './datos';
import { color } from './tema';

const ALTO = 260;
const TECHO = 12;
const PISO = 170; // el valor más bajo deja relleno visible debajo

type Props = {
  valores: number[];
  elegido?: number;
  alElegir: (indice: number | undefined) => void; // debe ser estable (un setState)
  descripcion: string;
};

/** Línea suave a todo el ancho. Al deslizar el dedo en horizontal se elige un punto (cada movimiento); en vertical la pantalla se desplaza. */
export function Grafica({ valores, elegido, alElegir, descripcion }: Props) {
  const ancho = useWindowDimensions().width;
  const ultimo = valores.length - 1;
  const { d, yDe } = useMemo(() => trazo(valores, ancho, TECHO, PISO), [valores, ancho]);

  const gestos = useMemo(() => {
    const elegir = (x: number) => alElegir(Math.min(Math.max(Math.round((x / ancho) * ultimo), 0), ultimo));
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: (e) => elegir(e.nativeEvent.pageX),
      onPanResponderMove: (e) => elegir(e.nativeEvent.pageX),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: () => alElegir(undefined),
      onPanResponderTerminate: () => alElegir(undefined),
    });
  }, [ancho, ultimo, alElegir]);

  const x = elegido === undefined || ultimo === 0 ? 0 : (elegido / ultimo) * ancho;
  return (
    <View {...gestos.panHandlers} accessible accessibilityRole="image" accessibilityLabel={descripcion}>
      <Revelar key={d} ancho={ancho}>
      <Svg width={ancho} height={ALTO} pointerEvents="none">
        <Defs>
          <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.area} stopOpacity="0.6" />
            <Stop offset="1" stopColor={color.area} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d={`${d}L${ancho},${ALTO}L0,${ALTO}Z`} fill="url(#area)" />
        <Path d={d} stroke={color.linea} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {elegido !== undefined && (
          <>
            <Line x1={x} x2={x} y1={0} y2={ALTO} stroke={color.suave} strokeWidth={1} />
            <Circle cx={x} cy={yDe(elegido)} r={6} fill={color.linea} stroke={color.fondo} strokeWidth={2} />
          </>
        )}
      </Svg>
      </Revelar>
    </View>
  );
}

/**
 * Descubre la gráfica de izquierda a derecha, como si la línea se dibujara. Se vuelve a montar (key) cada vez
 * que cambia la línea. La ventana entra desde la izquierda y el contenido se mueve al revés, así que se queda quieto.
 */
function Revelar({ ancho, children }: { ancho: number; children: ReactNode }) {
  const [x] = useState(() => new Animated.Value(-ancho));
  useEffect(() => { animar(x, 0, 700, true).start(); }, [x]);
  return (
    <Animated.View style={{ overflow: 'hidden', transform: [{ translateX: x }] }}>
      <Animated.View style={{ transform: [{ translateX: Animated.multiply(x, -1) }] }}>{children}</Animated.View>
    </Animated.View>
  );
}
