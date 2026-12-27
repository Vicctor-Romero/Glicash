import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MONEDAS, type Moneda } from './datos';
import { Hoja } from './Hoja';
import { color } from './tema';
import { t } from './textos';

type Props = { moneda: Moneda; alElegir: (moneda: Moneda) => void; alCerrar: () => void };

export function Monedas({ moneda, alElegir, alCerrar }: Props) {
  const [elegida, setElegida] = useState(moneda);
  return (
    <Hoja titulo={t.currency} accion={t.apply} alCerrar={alCerrar} alAceptar={() => alElegir(elegida)}>
      <Text style={s.ayuda}>{t.currencyHelp}</Text>
      <View accessibilityRole="radiogroup">
        {(Object.keys(MONEDAS) as Moneda[]).map((m) => (
          <Pressable
            key={m}
            onPress={() => setElegida(m)}
            accessibilityRole="radio"
            accessibilityState={{ checked: m === elegida }}
            accessibilityLabel={t.currencies[m]}
            style={[s.fila, m === elegida && { backgroundColor: color.entradaFondo, borderColor: color.entrada }]}
          >
            <Text style={s.nombre} numberOfLines={1}>{t.currencies[m]}</Text>
            <Text style={s.codigo}>{m}</Text>
          </Pressable>
        ))}
      </View>
    </Hoja>
  );
}

const s = StyleSheet.create({
  ayuda: { fontSize: 14, color: color.suave, marginBottom: 16 },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingHorizontal: 14, marginBottom: 8, borderRadius: 14, borderWidth: 1, borderColor: color.borde, backgroundColor: color.tarjeta },
  nombre: { flexShrink: 1, fontSize: 17, color: color.texto },
  codigo: { fontSize: 15, color: color.suave },
});
