import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { color } from './tema';

const hayVidrio = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

type VidrioProps = { children: ReactNode; style?: StyleProp<ViewStyle>; tinte?: string; interactivo?: boolean };

/** Liquid Glass en iOS 26 o posterior; en lo demás, una superficie sólida. */
export function Vidrio({ children, style, tinte, interactivo }: VidrioProps) {
  if (!hayVidrio) return <View style={[style, { backgroundColor: tinte ?? color.tarjeta }]}>{children}</View>;
  return <GlassView style={style} tintColor={tinte} isInteractive={interactivo} colorScheme="dark">{children}</GlassView>;
}

type BotonProps = {
  texto: string;
  onPress: () => void;
  tinte?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode; // icono antes del texto
};

export function BotonVidrio({ texto, onPress, tinte, disabled, style, children }: BotonProps) {
  return (
    <Vidrio style={[s.capsula, style]} tinte={tinte} interactivo>
      <Pressable
        style={({ pressed }) => [s.centro, pressed && { opacity: 0.6 }]} onPress={onPress} disabled={disabled}
        accessibilityRole="button" accessibilityLabel={texto} accessibilityState={{ disabled }}
      >
        {children}
        <Text style={[s.texto, disabled && { opacity: 0.5 }]}>{texto}</Text>
      </Pressable>
    </Vidrio>
  );
}

const s = StyleSheet.create({
  capsula: { height: 44, borderRadius: 999 },
  centro: { flexGrow: 1, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18 },
  texto: { color: '#fff', fontSize: 17, fontWeight: '600' },
});
