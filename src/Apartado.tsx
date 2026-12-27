import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput } from 'react-native';
import { borrarApartado, guardarApartado, type Apartado } from './datos';
import { Hoja } from './Hoja';
import { color } from './tema';
import { t } from './textos';

type Props = {
  apartado: Apartado | null; // null: uno nuevo
  borrable: boolean; // el último que queda no se puede borrar
  alCambiar: (id?: number) => void; // id del guardado; sin id, se borró
  alCerrar: () => void;
};

/** Hoja para crear un apartado, cambiarle el nombre o borrarlo. */
export function EditarApartado({ apartado, borrable, alCambiar, alCerrar }: Props) {
  const db = useSQLiteContext();
  const [nombre, setNombre] = useState(apartado ? apartado.nombre || t.mainSection : '');
  const [falta, setFalta] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  async function ejecutar(accion: () => Promise<number | void>) {
    setOcupado(true);
    try {
      alCambiar((await accion()) ?? undefined);
    } catch (e) {
      Alert.alert(t.error, String(e));
      setOcupado(false);
    }
  }

  const alGuardar = () => (nombre.trim() ? ejecutar(() => guardarApartado(db, nombre.trim(), apartado?.id)) : setFalta(true));
  const alBorrar = (a: Apartado) =>
    Alert.alert(t.confirmDeleteSection(a.nombre || t.mainSection), t.cannotUndo, [
      { text: t.cancel, style: 'cancel' },
      { text: t.delete, style: 'destructive', onPress: () => ejecutar(() => borrarApartado(db, a.id)) },
    ]);

  return (
    <Hoja titulo={apartado ? t.editSection : t.newSection} accion={t.save} alAceptar={alGuardar} alCerrar={alCerrar} ocupado={ocupado}>
      <Text style={s.etiqueta}>{t.sectionName}</Text>
      <TextInput
        style={[s.campo, falta && { borderColor: color.salida }]}
        value={nombre}
        onChangeText={(v) => { setNombre(v); setFalta(false); }}
        keyboardAppearance="dark" autoCapitalize="sentences" autoFocus={!apartado}
        placeholder={t.sectionPlaceholder} placeholderTextColor={color.suave}
        accessibilityLabel={t.sectionName}
        maxLength={24}
      />
      {falta
        ? <Text style={s.error} accessibilityLiveRegion="polite">{t.sectionNameMissing}</Text>
        : <Text style={s.ayuda}>{t.sectionHelp}</Text>}
      {apartado && borrable && (
        <Pressable style={s.borrar} disabled={ocupado} onPress={() => alBorrar(apartado)} accessibilityRole="button">
          <Text style={s.borrarTexto}>{t.deleteSection}</Text>
        </Pressable>
      )}
    </Hoja>
  );
}

const s = StyleSheet.create({
  etiqueta: { fontSize: 15, color: color.suave, marginBottom: 6 },
  campo: { backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, borderRadius: 14, padding: 14, fontSize: 17, color: color.texto },
  ayuda: { fontSize: 14, color: color.suave, marginTop: 10 },
  error: { color: color.salida, fontSize: 15, marginTop: 10 },
  borrar: { marginTop: 28, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  borrarTexto: { fontSize: 17, color: color.salida, fontWeight: '600' },
});
