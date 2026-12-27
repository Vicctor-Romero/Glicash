import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Animated, FlatList, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { animar } from './src/animar';
import { aFecha, aTexto, calcular, deFecha, inicioDe, listar, migrar, MONEDAS, monedaDePais, prestamos, type Moneda, type Movimiento, type Tipo } from './src/datos';
import { Flecha } from './src/Flecha';
import { Formulario } from './src/Formulario';
import { Grafica } from './src/Grafica';
import { Monedas } from './src/Monedas';
import { Rango } from './src/Rango';
import { color } from './src/tema';
import { idioma, pais, t } from './src/textos';
import { BotonVidrio, Vidrio } from './src/Vidrio';

const DIAS = { '7D': 7, '30D': 30, '90D': 90, '1Y': 365 };
type Periodo = keyof typeof DIAS | 'ALL' | { desde: string; hasta: string };

const fechaCorta = (fecha: string) =>
  deFecha(fecha).toLocaleDateString(idioma, { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * Prepara la base y, la primera vez, elige la moneda: la del país del teléfono.
 * Si ya hay movimientos (alguien que usaba la app cuando solo había dólares), la del último, para que no abra en una pantalla vacía.
 * Después manda lo que el usuario elija.
 */
async function iniciar(db: SQLiteDatabase) {
  await migrar(db);
  if (Storage.getItemSync('moneda') !== null) return;
  const ultimo = await db.getFirstAsync<{ moneda: string }>('SELECT moneda FROM movimientos ORDER BY id DESC LIMIT 1');
  Storage.setItemSync('moneda', ultimo?.moneda ?? monedaDePais(pais));
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SQLiteProvider databaseName="glicash.db" onInit={iniciar}>
        <Inicio />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

function Inicio() {
  const db = useSQLiteContext();
  const margen = useSafeAreaInsets();
  // La moneda elegida se recuerda entre aperturas; todo lo que se ve en pantalla es de esa moneda.
  const [moneda, setMoneda] = useState<Moneda>(() => {
    const guardada = Storage.getItemSync('moneda');
    return guardada !== null && guardada in MONEDAS ? (guardada as Moneda) : 'USD';
  });
  const [movimientos, setMovimientos] = useState<Movimiento[]>();
  const [periodo, setPeriodo] = useState<Periodo>('90D');
  const [metrica, setMetrica] = useState<'saldo' | 'ganado'>('saldo');
  const [elegido, setElegido] = useState<number>(); // punto señalado en la gráfica
  const [abierto, setAbierto] = useState<Movimiento | { nuevo: Tipo; prestamo?: number } | 'rango' | 'monedas'>();

  const cargar = useCallback(async () => {
    try {
      setMovimientos(await listar(db, moneda));
    } catch (e) {
      Alert.alert(t.error, String(e));
    }
  }, [db, moneda]);

  useEffect(() => { cargar(); }, [cargar]);

  const hoy = aFecha(new Date());
  // La gráfica empieza en el primer movimiento: los días vacíos de antes solo aplastarían la línea.
  const primera = movimientos?.at(-1)?.fecha ?? hoy;
  const inicio = primera < hoy ? primera : hoy;
  const [desde, hasta] =
    typeof periodo === 'object' ? [periodo.desde, periodo.hasta]
    : periodo === 'ALL' ? [inicio, hoy]
    : [[inicioDe(DIAS[periodo], hoy), inicio].sort()[1], hoy];

  const { puntos, ganado, gastado } = useMemo(() => calcular(movimientos ?? [], desde, hasta), [movimientos, desde, hasta]);
  const valores = useMemo(() => puntos.map((p) => p[metrica]), [puntos, metrica]);
  const deudas = useMemo(() => prestamos(movimientos ?? []), [movimientos]);

  if (!movimientos) return <View style={s.pantalla} />;

  const pendientes = deudas.filter((p) => p.resta > 0);
  const personaDe = new Map(deudas.map((p) => [p.id, p.persona]));
  const tituloDe = (m: Movimiento) =>
    m.persona !== null ? t.loanTo(m.persona)
    : m.prestamo_id !== null ? t.repaymentFrom(personaDe.get(m.prestamo_id) ?? '?')
    : m.nota || t.type[m.tipo];
  const detalleDe = (m: Movimiento) =>
    m.persona !== null || m.prestamo_id !== null ? m.nota : m.cuenta === 0 ? t.notCounted[m.tipo] : '';

  const dinero = (centavos: number) => aTexto(centavos, moneda);
  const cambiarMoneda = (nueva: Moneda) => {
    setAbierto(undefined);
    if (nueva === moneda) return;
    Storage.setItemSync('moneda', nueva);
    setElegido(undefined);
    setMovimientos(undefined); // pantalla vacía un instante: evita ver los movimientos de la otra moneda con el símbolo nuevo
    setMoneda(nueva);
  };
  const dia = elegido === undefined ? undefined : puntos[elegido];
  const nombre = metrica === 'saldo' ? t.balance : t.earnings;
  const cuando =
    typeof periodo === 'object' ? t.between(fechaCorta(desde), fechaCorta(hasta))
    : t.over(periodo === 'ALL' ? t.allTime : periodo);

  const encabezado = (
    <View style={{ paddingTop: margen.top + 20 }}>
      <View style={s.resumen}>
        <View style={s.cabecera}>
          <Pressable
            style={s.encoge}
            onPress={() => setMetrica(metrica === 'saldo' ? 'ganado' : 'saldo')}
            accessibilityRole="button" accessibilityHint={t.switchMetric} hitSlop={10}
          >
            <Text style={s.titulo}>
              {dia ? fechaCorta(dia.fecha) : <>{t.your}<Text style={s.subrayado}>{nombre}</Text>{cuando}</>}
            </Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [s.moneda, pressed && { opacity: 0.6 }]} onPress={() => setAbierto('monedas')}
            accessibilityRole="button" accessibilityLabel={`${t.currency}: ${t.currencies[moneda]}`} hitSlop={10}
          >
            <Text style={s.monedaTexto}>{moneda}</Text>
          </Pressable>
        </View>
        <View style={s.cifras}>
          <Total moneda={moneda} centavos={(dia ?? puntos[puntos.length - 1])[metrica]} fijo={dia !== undefined} />
          <View style={s.pildoras}>
            <Pildora moneda={moneda} tipo="entrada" etiqueta={t.earned} centavos={ganado} />
            <Pildora moneda={moneda} tipo="salida" etiqueta={t.spent} centavos={-gastado} />
          </View>
        </View>
      </View>

      <Grafica
        valores={valores} elegido={elegido} alElegir={setElegido}
        descripcion={`${t.your}${nombre}${cuando}: ${dinero(valores[0])} – ${dinero(valores[valores.length - 1])}`}
      />

      <Vidrio style={s.periodos}>
        {([...Object.keys(DIAS), 'ALL', 'CUSTOM'] as (keyof typeof DIAS | 'ALL' | 'CUSTOM')[]).map((p) => {
          const activo = p === 'CUSTOM' ? typeof periodo === 'object' : p === periodo;
          return (
            <Pressable
              key={p}
              onPress={() => (p === 'CUSTOM' ? setAbierto('rango') : setPeriodo(p))}
              accessibilityRole="button" accessibilityState={{ selected: activo }}
              style={[s.periodo, activo && s.periodoActivo]}
            >
              <Text style={[s.periodoTexto, activo && { color: '#fff' }]}>
                {p === 'ALL' ? t.all : p === 'CUSTOM' ? t.custom : p}
              </Text>
            </Pressable>
          );
        })}
      </Vidrio>

      {pendientes.length > 0 && (
        <>
          <View style={s.seccionFila}>
            <Text style={s.seccion} accessibilityRole="header">{t.owed}</Text>
            <Text style={s.seccionTotal}>{dinero(pendientes.reduce((suma, p) => suma + p.resta, 0))}</Text>
          </View>
          {pendientes.map((p) => (
            <Pressable
              key={p.id} style={fila} accessibilityRole="button"
              onPress={() => setAbierto({ nuevo: 'entrada', prestamo: p.id })}
            >
              <View style={s.flex}>
                <Text style={s.nota} numberOfLines={1}>{p.persona}</Text>
                <Text style={s.detalle}>{t.leftOf(dinero(p.resta), dinero(p.monto))}</Text>
              </View>
              <Text style={s.cobrar}>{t.addRepayment}</Text>
            </Pressable>
          ))}
        </>
      )}

      <Text style={s.seccion} accessibilityRole="header">{t.transactions}</Text>
    </View>
  );

  return (
    <View style={s.pantalla}>
      <FlatList
        data={movimientos}
        keyExtractor={(m) => String(m.id)}
        ListHeaderComponent={encabezado}
        ListEmptyComponent={<Text style={s.vacio}>{t.empty}</Text>}
        contentContainerStyle={{ paddingBottom: margen.bottom + 100 }}
        scrollEnabled={elegido === undefined}
        renderItem={({ item: m, index }) => (
          <Aparecer orden={index}>
            <Pressable style={fila} onPress={() => setAbierto(m)} accessibilityRole="button">
              <View style={s.flex}>
                <Text style={s.nota} numberOfLines={1}>{tituloDe(m)}</Text>
                <Text style={s.detalle}>{fechaCorta(m.fecha)}</Text>
                {detalleDe(m) !== '' && <Text style={s.detalle} numberOfLines={1}>{detalleDe(m)}</Text>}
              </View>
              <Text style={[s.monto, { color: color[m.tipo] }]}>{m.tipo === 'entrada' ? '+' : '-'}{dinero(m.monto)}</Text>
            </Pressable>
          </Aparecer>
        )}
      />

      <View style={[s.botones, { bottom: margen.bottom + 12 }]}>
        {(['entrada', 'salida'] as const).map((tipo) => (
          <BotonVidrio
            key={tipo} texto={t.type[tipo]} tinte={color[`${tipo}Boton`]} style={s.boton}
            onPress={() => setAbierto({ nuevo: tipo })}
          >
            <Flecha tipo={tipo} color="#fff" lado={14} />
          </BotonVidrio>
        ))}
      </View>

      {abierto === 'rango' ? (
        <Rango
          desde={desde} hasta={hasta}
          alElegir={(d, h) => { setPeriodo({ desde: d, hasta: h }); setAbierto(undefined); }}
          alCerrar={() => setAbierto(undefined)}
        />
      ) : abierto === 'monedas' ? (
        <Monedas moneda={moneda} alElegir={cambiarMoneda} alCerrar={() => setAbierto(undefined)} />
      ) : abierto && (
        <Formulario
          moneda={moneda}
          tipo={'nuevo' in abierto ? abierto.nuevo : abierto.tipo}
          movimiento={'nuevo' in abierto ? undefined : abierto}
          prestamos={deudas}
          prestamoInicial={'nuevo' in abierto ? abierto.prestamo : undefined}
          alCerrar={() => setAbierto(undefined)}
          alCambiar={cargar}
        />
      )}
    </View>
  );
}

/** Cuenta desde la cifra que se ve hasta la nueva. Con `fijo` (al deslizar el dedo por la gráfica) cambia al instante. */
function useConteo(centavos: number, fijo = false) {
  const [visto, setVisto] = useState(0);
  useEffect(() => {
    if (fijo) { setVisto(centavos); return; }
    const valor = new Animated.Value(visto);
    valor.addListener(({ value }) => setVisto(Math.round(value)));
    animar(valor, centavos, 500).start();
    return () => { valor.stopAnimation(); valor.removeAllListeners(); };
    // `visto` se lee solo al arrancar: es la cifra que hay en pantalla en ese momento.
  }, [centavos, fijo]);
  return fijo ? centavos : visto;
}

function Total({ moneda, centavos, fijo }: { moneda: Moneda; centavos: number; fijo: boolean }) {
  const final = aTexto(centavos, moneda);
  const visto = aTexto(useConteo(centavos, fijo), moneda);
  const cifra = (texto: string, estilo: StyleProp<ViewStyle>) => {
    const punto = texto.indexOf('.');
    return (
      <View style={[s.total, estilo]}>
        <Text style={s.entero}>{texto.slice(0, punto)}</Text>
        <Text style={s.centavos}>{texto.slice(punto)}</Text>
      </View>
    );
  };
  // Una copia invisible de la cifra más larga (la final o la que se ve) reserva el ancho:
  // así las píldoras no saltan de renglón cuando la cuenta termina.
  return (
    <View accessible accessibilityLabel={final}>
      {cifra(final.length > visto.length ? final : visto, { opacity: 0 })}
      {cifra(visto, StyleSheet.absoluteFill)}
    </View>
  );
}

/** Las filas entran en cascada al abrir la app; una fila nueva aparece suavemente. */
function Aparecer({ orden, children }: { orden: number; children: ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => { animar(v, 1, 300, true, Math.min(orden, 8) * 40).start(); }, [v]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });
  return <Animated.View style={{ opacity: v, transform: [{ translateY }] }}>{children}</Animated.View>;
}

const fila = ({ pressed }: { pressed: boolean }): ViewStyle[] => [s.fila, pressed ? { opacity: 0.5 } : {}];

function Pildora({ moneda, tipo, etiqueta, centavos }: { moneda: Moneda; tipo: 'entrada' | 'salida'; etiqueta: string; centavos: number }) {
  const texto = aTexto(useConteo(centavos), moneda);
  return (
    <View style={[s.pildora, { backgroundColor: color[`${tipo}Fondo`] }]} accessible accessibilityLabel={`${etiqueta} ${aTexto(centavos, moneda)}`}>
      <Flecha tipo={tipo} color={color[tipo]} />
      <Text style={[s.pildoraTexto, { color: color[tipo] }]}>{etiqueta} {texto}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  pantalla: { flex: 1, backgroundColor: color.fondo },
  resumen: { paddingHorizontal: 20, marginBottom: 12 },
  cabecera: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  encoge: { flexShrink: 1 },
  titulo: { color: color.texto, fontSize: 20, fontWeight: '500' },
  moneda: { height: 30, borderRadius: 15, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde },
  monedaTexto: { color: color.texto, fontSize: 14, fontWeight: '600' },
  subrayado: { textDecorationLine: 'underline' },
  // Si las cifras no caben en una línea, las píldoras bajan.
  cifras: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10 },
  total: { flexDirection: 'row', alignItems: 'flex-start' },
  entero: { color: color.texto, fontSize: 38, lineHeight: 44, fontVariant: ['tabular-nums'] },
  centavos: { color: color.texto, fontSize: 20, lineHeight: 28, fontWeight: '500', fontVariant: ['tabular-nums'] },
  pildoras: { flexDirection: 'row', gap: 8 },
  pildora: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, borderRadius: 17, paddingHorizontal: 12 },
  pildoraTexto: { fontSize: 15, fontWeight: '500', fontVariant: ['tabular-nums'] },
  periodos: { flexDirection: 'row', marginHorizontal: 16, marginTop: -28, height: 52, borderRadius: 26, padding: 4 },
  periodo: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', borderRadius: 22, paddingHorizontal: 6 },
  periodoActivo: { backgroundColor: 'rgba(255,255,255,0.16)' },
  periodoTexto: { color: color.suave, fontSize: 15, fontWeight: '600' },
  seccion: { color: color.texto, fontSize: 20, fontWeight: '600', marginTop: 28, marginBottom: 6, paddingHorizontal: 20 },
  seccionFila: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  seccionTotal: { color: color.suave, fontSize: 17, fontVariant: ['tabular-nums'], paddingRight: 20 },
  cobrar: { color: color.entrada, fontSize: 16, fontWeight: '600' },
  vacio: { textAlign: 'center', color: color.suave, fontSize: 17, lineHeight: 25, marginTop: 32, paddingHorizontal: 32 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.borde },
  nota: { fontSize: 17, color: color.texto },
  detalle: { fontSize: 14, color: color.suave, marginTop: 2 },
  monto: { fontSize: 17, fontWeight: '500', fontVariant: ['tabular-nums'] },
  botones: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 12 },
  boton: { flex: 1, height: 54 },
});
