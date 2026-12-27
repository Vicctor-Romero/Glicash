import { StyleSheet, Text, View } from 'react-native';
import { aTexto, type Moneda, type Tipo } from './datos';
import { Hoja } from './Hoja';
import { color } from './tema';
import { t } from './textos';

type Props = { tipo: Tipo; moneda: Moneda; periodo: string; filas: [string, number][]; alCerrar: () => void };

/** Lo ganado o lo gastado en el periodo, repartido por categoría. */
export function Resumen({ tipo, moneda, periodo, filas, alCerrar }: Props) {
  const total = filas.reduce((suma, [, centavos]) => suma + centavos, 0);
  return (
    <Hoja titulo={t.byCategory[tipo]} alCerrar={alCerrar}>
      <Text style={s.periodo}>{periodo}</Text>
      {filas.length === 0 && <Text style={s.vacio}>{t.nothingInPeriod}</Text>}
      {filas.map(([categoria, centavos]) => (
        <View key={categoria} style={s.fila} accessible>
          <View style={s.renglon}>
            <Text style={s.nombre} numberOfLines={1}>{categoria || t.noCategory}</Text>
            <Text style={s.monto}>{aTexto(centavos, moneda)}</Text>
            <Text style={s.parte}>{Math.round((centavos / total) * 100)}%</Text>
          </View>
          <View style={s.barra}>
            <View style={{ width: `${(centavos / total) * 100}%`, height: 6, borderRadius: 3, backgroundColor: color[tipo] }} />
          </View>
        </View>
      ))}
    </Hoja>
  );
}

const s = StyleSheet.create({
  periodo: { fontSize: 15, color: color.suave, marginBottom: 12 },
  vacio: { fontSize: 17, color: color.suave, textAlign: 'center', marginTop: 32 },
  fila: { paddingVertical: 12 },
  renglon: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginBottom: 8 },
  nombre: { flex: 1, fontSize: 17, color: color.texto },
  monto: { fontSize: 17, fontWeight: '500', color: color.texto, fontVariant: ['tabular-nums'] },
  parte: { width: 44, textAlign: 'right', fontSize: 15, color: color.suave, fontVariant: ['tabular-nums'] },
  barra: { height: 6, borderRadius: 3, backgroundColor: color.tarjeta },
});
