import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MONEDAS, type Moneda } from './datos';
import { Hoja, Opcion } from './Hoja';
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
          <Opcion key={m} texto={t.currencies[m]} detalle={m} elegida={m === elegida} onPress={() => setElegida(m)} />
        ))}
      </View>
    </Hoja>
  );
}

const s = StyleSheet.create({
  ayuda: { fontSize: 14, color: color.suave, marginBottom: 16 },
});
