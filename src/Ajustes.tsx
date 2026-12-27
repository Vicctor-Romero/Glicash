import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Hoja, Opcion } from './Hoja';
import { color } from './tema';
import { idiomaElegido, t, type Idioma } from './textos';

type Props = { alElegirIdioma: (idioma: Idioma | null) => void; alBorrarTodo: () => void; alCerrar: () => void };

// Cada idioma se escribe en su propio idioma; null es el del teléfono.
const IDIOMAS: [Idioma | null, string?][] = [[null], ['en', 'English'], ['es', 'Español']];

export function Ajustes({ alElegirIdioma, alBorrarTodo, alCerrar }: Props) {
  const [idioma, setIdioma] = useState(idiomaElegido);
  const confirmar = () =>
    Alert.alert(t.confirmDeleteAll, t.deleteAllHelp, [
      { text: t.cancel, style: 'cancel' },
      { text: t.delete, style: 'destructive', onPress: alBorrarTodo },
    ]);
  return (
    <Hoja titulo={t.settings} accion={t.apply} alCerrar={alCerrar} alAceptar={() => alElegirIdioma(idioma)}>
      <Text style={s.etiqueta}>{t.language}</Text>
      <View accessibilityRole="radiogroup">
        {IDIOMAS.map(([codigo, nombre = t.languageAuto]) => (
          <Opcion key={nombre} texto={nombre} elegida={codigo === idioma} onPress={() => setIdioma(codigo)} />
        ))}
      </View>
      <Pressable style={s.borrar} onPress={confirmar} accessibilityRole="button">
        <Text style={s.borrarTexto}>{t.deleteAll}</Text>
      </Pressable>
    </Hoja>
  );
}

const s = StyleSheet.create({
  etiqueta: { fontSize: 15, color: color.suave, marginBottom: 6 },
  borrar: { marginTop: 28, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  borrarTexto: { fontSize: 17, color: color.salida, fontWeight: '600' },
});
