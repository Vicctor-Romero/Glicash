import { AccessibilityInfo, Animated, Easing } from 'react-native';

// Con "Reducir movimiento" activado en el teléfono, todo cambia al instante.
let quieto = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { quieto = v; });
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { quieto = v; });

/** Lleva `valor` hasta `meta` frenando al final. `nativo` solo sirve para opacidad y transformaciones. */
export const animar = (valor: Animated.Value, meta: number, ms: number, nativo = false, espera = 0) =>
  Animated.timing(valor, {
    toValue: meta, duration: quieto ? 0 : ms, delay: quieto ? 0 : espera,
    easing: Easing.out(Easing.cubic), useNativeDriver: nativo,
  });
