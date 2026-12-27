import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CampoFecha } from './CampoFecha';
import { aCentavos, aFecha, aTexto, borrar, guardar, type Moneda, type Movimiento, type Prestamo, type Tipo } from './datos';
import { Hoja } from './Hoja';
import { color } from './tema';
import { t } from './textos';

type Clase = 'normal' | 'prestamo' | 'abono' | 'otro';
const CLASES: Record<Tipo, Clase[]> = { entrada: ['normal', 'abono', 'otro'], salida: ['normal', 'prestamo', 'otro'] };

type Props = {
  moneda: Moneda;
  tipo: Tipo;
  movimiento?: Movimiento; // sin él, se crea uno nuevo
  prestamos: Prestamo[];
  prestamoInicial?: number; // abre directo en "abono" a este préstamo
  alCerrar: () => void;
  alCambiar: () => void;
};

export function Formulario({ moneda, tipo, movimiento, prestamos, prestamoInicial, alCerrar, alCambiar }: Props) {
  const db = useSQLiteContext();
  const [clase, setClase] = useState<Clase>(
    movimiento?.persona != null ? 'prestamo'
    : (movimiento?.prestamo_id ?? prestamoInicial) != null ? 'abono'
    : movimiento?.cuenta === 0 ? 'otro' : 'normal',
  );
  const [monto, setMonto] = useState(() => {
    // Al editar, el monto guardado; al abonar desde un préstamo, lo que falta (lo más común).
    const centavos = movimiento?.monto ?? prestamos.find((p) => p.id === prestamoInicial)?.resta;
    return centavos ? (centavos / 100).toFixed(2) : '';
  });
  const [nota, setNota] = useState(movimiento?.nota ?? '');
  const [fecha, setFecha] = useState(movimiento?.fecha ?? aFecha(new Date()));
  const [persona, setPersona] = useState(movimiento?.persona ?? '');
  const [prestamoId, setPrestamoId] = useState(movimiento?.prestamo_id ?? prestamoInicial);
  const [error, setError] = useState<'monto' | 'persona' | 'prestamo'>();
  const [ocupado, setOcupado] = useState(false);

  // Un préstamo o un abono ya guardado no cambia de clase: sus abonos quedarían sueltos.
  const fijo = movimiento !== undefined && (clase === 'prestamo' || clase === 'abono');
  const clases = fijo ? [] : movimiento ? (['normal', 'otro'] as const) : CLASES[tipo];
  const nombres: Partial<Record<Clase, string>> = t.kind[tipo];
  const abiertos = prestamos.filter((p) => p.resta > 0 || p.id === prestamoId);

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    try {
      await accion();
    } catch (e) {
      Alert.alert(t.error, String(e));
      setOcupado(false);
      return;
    }
    alCambiar();
    alCerrar();
  }

  function alGuardar() {
    const centavos = aCentavos(monto);
    if (centavos === null) return setError('monto');
    if (clase === 'prestamo' && !persona.trim()) return setError('persona');
    if (clase === 'abono' && prestamoId === undefined) return setError('prestamo');
    ejecutar(() =>
      guardar(db, {
        id: movimiento?.id, moneda, tipo, monto: centavos, fecha, nota: nota.trim(),
        cuenta: clase === 'normal' ? 1 : 0,
        persona: clase === 'prestamo' ? persona.trim() : null,
        prestamo_id: clase === 'abono' ? prestamoId! : null,
      }),
    );
  }

  function alBorrar(id: number) {
    Alert.alert(clase === 'prestamo' ? t.confirmDeleteLoan : t.confirmDelete, t.cannotUndo, [
      { text: t.cancel, style: 'cancel' },
      { text: t.delete, style: 'destructive', onPress: () => ejecutar(() => borrar(db, id)) },
    ]);
  }

  function elegirPrestamo(p: Prestamo) {
    setPrestamoId(p.id);
    setError(undefined);
    if (!monto) setMonto((p.resta / 100).toFixed(2));
  }

  const ayuda = clase === 'otro' ? t.kindHelp.otro[tipo] : clase === 'normal' ? undefined : t.kindHelp[clase];

  return (
    <Hoja
      titulo={movimiento ? `${t.editTitle}: ${nombres[clase]}` : t.type[tipo]} accion={t.save}
      alAceptar={alGuardar} alCerrar={alCerrar} ocupado={ocupado}
    >
      {clases.length > 0 && (
        <View style={s.clases} accessibilityRole="radiogroup">
          {clases.map((op) => (
            <Pressable
              key={op}
              onPress={() => { setClase(op); setError(undefined); }}
              accessibilityRole="radio"
              accessibilityState={{ checked: clase === op }}
              style={[s.clase, clase === op && { backgroundColor: color[`${tipo}Fondo`], borderColor: color[tipo] }]}
            >
              <Text style={[s.claseTexto, clase === op && { color: color[tipo] }]}>{nombres[op]}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {ayuda && <Text style={s.ayuda}>{ayuda}</Text>}

      <Text style={s.etiqueta}>{t.amount} ({moneda})</Text>
      <TextInput
        style={[s.campo, s.monto, error === 'monto' && s.campoError]}
        value={monto}
        onChangeText={(v) => { setMonto(v); setError(undefined); }}
        keyboardType="decimal-pad" keyboardAppearance="dark"
        placeholder="0.00" placeholderTextColor={color.suave}
        accessibilityLabel={t.amount}
        autoFocus={!movimiento && prestamoInicial === undefined}
      />
      {error === 'monto' && <Text style={s.error} accessibilityLiveRegion="polite">{t.invalidAmount}</Text>}

      {clase === 'prestamo' && (
        <>
          <Text style={s.etiqueta}>{t.who}</Text>
          <TextInput
            style={[s.campo, error === 'persona' && s.campoError]}
            value={persona}
            onChangeText={(v) => { setPersona(v); setError(undefined); }}
            keyboardAppearance="dark" autoCapitalize="words"
            placeholder={t.whoPlaceholder} placeholderTextColor={color.suave}
            accessibilityLabel={t.who}
            maxLength={60}
          />
          {error === 'persona' && <Text style={s.error} accessibilityLiveRegion="polite">{t.whoMissing}</Text>}
        </>
      )}

      {clase === 'abono' && (
        <>
          <Text style={s.etiqueta}>{t.whichLoan}</Text>
          {abiertos.length === 0 && <Text style={s.vacio}>{t.noLoans}</Text>}
          <View accessibilityRole="radiogroup">
            {abiertos.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => elegirPrestamo(p)}
                disabled={fijo}
                accessibilityRole="radio"
                accessibilityState={{ checked: p.id === prestamoId }}
                style={[s.prestamo, p.id === prestamoId && { backgroundColor: color.entradaFondo, borderColor: color.entrada }]}
              >
                <Text style={s.prestamoNombre} numberOfLines={1}>{p.persona}</Text>
                <Text style={s.prestamoResta}>{t.left(aTexto(p.resta, moneda))}</Text>
              </Pressable>
            ))}
          </View>
          {error === 'prestamo' && <Text style={s.error} accessibilityLiveRegion="polite">{t.loanMissing}</Text>}
        </>
      )}

      <Text style={s.etiqueta}>{t.note}</Text>
      <TextInput
        style={s.campo}
        value={nota}
        onChangeText={setNota}
        keyboardAppearance="dark"
        placeholder={t.notePlaceholder} placeholderTextColor={color.suave}
        accessibilityLabel={t.note}
        maxLength={200}
      />

      <CampoFecha etiqueta={t.date} fecha={fecha} alCambiar={setFecha} />

      {movimiento && (
        <Pressable style={s.borrar} disabled={ocupado} onPress={() => alBorrar(movimiento.id)} accessibilityRole="button">
          <Text style={s.borrarTexto}>{t.delete}</Text>
        </Pressable>
      )}
    </Hoja>
  );
}

const s = StyleSheet.create({
  clases: { flexDirection: 'row', gap: 8 },
  clase: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: color.borde, backgroundColor: color.tarjeta, paddingHorizontal: 4 },
  claseTexto: { fontSize: 16, fontWeight: '600', color: color.texto },
  ayuda: { fontSize: 14, color: color.suave, marginTop: 10 },
  etiqueta: { fontSize: 15, color: color.suave, marginTop: 20, marginBottom: 6 },
  campo: { backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, borderRadius: 14, padding: 14, fontSize: 17, color: color.texto },
  campoError: { borderColor: color.salida },
  monto: { fontSize: 34, fontWeight: '500', fontVariant: ['tabular-nums'] },
  error: { color: color.salida, fontSize: 15, marginTop: 6 },
  vacio: { color: color.suave, fontSize: 16 },
  prestamo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingHorizontal: 14, marginBottom: 8, borderRadius: 14, borderWidth: 1, borderColor: color.borde, backgroundColor: color.tarjeta },
  prestamoNombre: { flexShrink: 1, fontSize: 17, color: color.texto },
  prestamoResta: { fontSize: 15, color: color.suave, fontVariant: ['tabular-nums'] },
  borrar: { marginTop: 28, minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  borrarTexto: { fontSize: 17, color: color.salida, fontWeight: '600' },
});
