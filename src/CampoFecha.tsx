import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { aFecha, deFecha } from './datos';
import { color } from './tema';
import { idioma } from './textos';

type Props = { etiqueta: string; fecha: string; alCambiar: (fecha: string) => void };

/** Selector de fecha nativo. No permite fechas futuras. */
export function CampoFecha({ etiqueta, fecha, alCambiar }: Props) {
  const value = deFecha(fecha);
  const comun = {
    value,
    mode: 'date' as const,
    maximumDate: new Date(),
    onValueChange: (_: unknown, d: Date) => alCambiar(aFecha(d)),
  };
  return (
    <View style={s.fila}>
      <Text style={s.texto}>{etiqueta}</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          {...comun} display="compact" locale={idioma} themeVariant="dark" accentColor={color.linea}
          accessibilityLabel={etiqueta}
        />
      ) : (
        <Pressable hitSlop={12} accessibilityRole="button" onPress={() => DateTimePickerAndroid.open(comun)}>
          <Text style={s.enlace}>{value.toLocaleDateString(idioma, { dateStyle: 'medium' })}</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, minHeight: 44 },
  texto: { fontSize: 17, color: color.texto },
  enlace: { fontSize: 17, color: color.linea },
});
