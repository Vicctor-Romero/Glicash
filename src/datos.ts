import type { SQLiteDatabase } from 'expo-sqlite';

// Código ISO y símbolo. Cada moneda tiene su propio saldo, gráfica y préstamos; nunca se suman ni se convierten.
// ponytail: lista fija y solo monedas de 2 decimales (los montos son centavos enteros).
// Para otra moneda: una línea aquí y su nombre en textos.ts. Yen o peso chileno (sin decimales) pedirían cambiar aCentavos y aTexto.
export const MONEDAS = {
  USD: '$', MXN: '$', EUR: '€', CAD: '$', GBP: '£', AUD: '$', BRL: 'R$',
  COP: '$', ARS: '$', PEN: 'S/', GTQ: 'Q', DOP: '$', INR: '₹', PHP: '₱',
} as const;
export type Moneda = keyof typeof MONEDAS;

const DE_PAIS: Record<string, Moneda> = {
  US: 'USD', MX: 'MXN', CA: 'CAD', GB: 'GBP', AU: 'AUD', BR: 'BRL', CO: 'COP',
  AR: 'ARS', PE: 'PEN', GT: 'GTQ', DO: 'DOP', IN: 'INR', PH: 'PHP',
};
const EURO = 'AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ');

/** La moneda con la que empieza la app según el país del teléfono (MX, US…). Si el país no está en la lista, dólares. */
export function monedaDePais(pais: string | undefined): Moneda {
  if (pais === undefined) return 'USD';
  return DE_PAIS[pais] ?? (EURO.includes(pais) ? 'EUR' : 'USD');
}
export type Tipo = 'entrada' | 'salida';

export type Movimiento = {
  id: number;
  moneda: Moneda;
  tipo: Tipo;
  monto: number; // centavos, siempre positivo
  fecha: string; // AAAA-MM-DD, hora local
  nota: string;
  categoria: string; // de dónde viene o a dónde va, escrita por el usuario; '' = sin categoría. Solo en ganancias y gastos
  cuenta: 0 | 1; // 0 = mueve el efectivo pero no es ganancia ni gasto (saldo inicial, depósito al banco, préstamos)
  persona: string | null; // solo en préstamos: a quién se le prestó (salida)
  prestamo_id: number | null; // solo en abonos: el préstamo que se está pagando (entrada)
  apartado: number; // la pantalla a la que pertenece (Principal, Rentas…)
};

/** Una pantalla con su propio saldo, gráfica, movimientos y préstamos. El primero nace sin nombre y se muestra como "Principal". */
export type Apartado = { id: number; nombre: string };

export type Prestamo = { id: number; persona: string; fecha: string; monto: number; pagado: number; resta: number };

export type Punto = { fecha: string; saldo: number; ganado: number }; // ganado: acumulado desde el inicio del periodo

// Una entrada por versión de la base. Nunca editar las ya publicadas: agregar otra al final.
export const MIGRACIONES = [
  `CREATE TABLE movimientos (
    id INTEGER PRIMARY KEY,
    moneda TEXT NOT NULL CHECK (length(moneda) = 3),
    tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'salida')),
    monto INTEGER NOT NULL CHECK (monto > 0),
    fecha TEXT NOT NULL,
    nota TEXT NOT NULL DEFAULT '',
    cuenta INTEGER NOT NULL DEFAULT 1 CHECK (cuenta IN (0, 1))
  );`,
  `ALTER TABLE movimientos ADD COLUMN persona TEXT;
   ALTER TABLE movimientos ADD COLUMN prestamo_id INTEGER;`,
  `ALTER TABLE movimientos ADD COLUMN categoria TEXT NOT NULL DEFAULT '';`,
  `CREATE TABLE apartados (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL DEFAULT '');
   INSERT INTO apartados (id) VALUES (1);
   ALTER TABLE movimientos ADD COLUMN apartado INTEGER NOT NULL DEFAULT 1;`,
];

export async function migrar(db: SQLiteDatabase) {
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version >= MIGRACIONES.length) return;
  await db.withTransactionAsync(async () => {
    for (const sql of MIGRACIONES.slice(version)) await db.execAsync(sql);
    await db.execAsync(`PRAGMA user_version = ${MIGRACIONES.length}`);
  });
}

// ponytail: carga todo el historial; paginar si algún día pasa de varios miles
export function listar(db: SQLiteDatabase, moneda: Moneda, apartado: number) {
  return db.getAllAsync<Movimiento>(
    'SELECT * FROM movimientos WHERE moneda = ? AND apartado = ? ORDER BY fecha DESC, id DESC',
    [moneda, apartado],
  );
}

export function listarApartados(db: SQLiteDatabase) {
  return db.getAllAsync<Apartado>('SELECT id, nombre FROM apartados ORDER BY id');
}

/** Crea el apartado o, con `id`, le cambia el nombre. Devuelve su id. */
export async function guardarApartado(db: SQLiteDatabase, nombre: string, id?: number) {
  if (id === undefined) return (await db.runAsync('INSERT INTO apartados (nombre) VALUES (?)', [nombre])).lastInsertRowId;
  await db.runAsync('UPDATE apartados SET nombre = ? WHERE id = ?', [nombre, id]);
  return id;
}

/** Borra el apartado con todos sus movimientos, de todas las monedas. */
export async function borrarApartado(db: SQLiteDatabase, id: number) {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM movimientos WHERE apartado = ?', [id]);
    await db.runAsync('DELETE FROM apartados WHERE id = ?', [id]);
  });
}

export async function guardar(db: SQLiteDatabase, m: Omit<Movimiento, 'id'> & { id?: number }) {
  const valores = [m.tipo, m.monto, m.fecha, m.nota, m.cuenta, m.persona, m.prestamo_id, m.categoria, m.apartado];
  if (m.id === undefined) {
    await db.runAsync(
      'INSERT INTO movimientos (tipo, monto, fecha, nota, cuenta, persona, prestamo_id, categoria, apartado, moneda) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [...valores, m.moneda],
    );
  } else {
    await db.runAsync(
      'UPDATE movimientos SET tipo = ?, monto = ?, fecha = ?, nota = ?, cuenta = ?, persona = ?, prestamo_id = ?, categoria = ?, apartado = ? WHERE id = ?',
      [...valores, m.id],
    );
  }
}

/** Borra el movimiento. Si es un préstamo, también sus abonos, para que no queden huérfanos. */
export async function borrar(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM movimientos WHERE id = ?1 OR prestamo_id = ?1', [id]);
}

/** Borra todos los movimientos de todas las monedas y apartados. Los apartados se quedan, vacíos. */
export async function borrarTodo(db: SQLiteDatabase) {
  await db.runAsync('DELETE FROM movimientos');
}

/** Cada préstamo con lo que ya se abonó y lo que falta. */
export function prestamos(movimientos: Movimiento[]): Prestamo[] {
  const pagado = new Map<number, number>();
  for (const m of movimientos) {
    if (m.prestamo_id !== null) pagado.set(m.prestamo_id, (pagado.get(m.prestamo_id) ?? 0) + m.monto);
  }
  return movimientos
    .filter((m) => m.persona !== null)
    .map((m) => {
      const abonado = pagado.get(m.id) ?? 0;
      return { id: m.id, persona: m.persona!, fecha: m.fecha, monto: m.monto, pagado: abonado, resta: Math.max(m.monto - abonado, 0) };
    });
}

/** "1,234.50", "12.5" o "12,50" a centavos. Devuelve null si no es un monto válido mayor que cero. */
export function aCentavos(texto: string): number | null {
  const t = texto.replace(/[\s$]/g, '');
  // Una coma seguida de 1 o 2 dígitos es decimal; seguida de 3, separa miles.
  const m = /^(\d*)(?:[.,](\d{0,2}))?$/.exec(t) ?? /^(\d{1,3}(?:,\d{3})+)(?:\.(\d{0,2}))?$/.exec(t);
  if (!m) return null;
  const entero = m[1].replace(/,/g, '');
  if (entero.length > 9) return null;
  const centavos = Number(entero || '0') * 100 + Number((m[2] ?? '').padEnd(2, '0'));
  return centavos > 0 ? centavos : null;
}

export function aTexto(centavos: number, moneda: Moneda): string {
  const n = Math.abs(centavos) / 100;
  const cifra = n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${centavos < 0 ? '-' : ''}${MONEDAS[moneda]}${cifra}`;
}

export function aFecha(d: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** Interpreta AAAA-MM-DD en hora local; new Date(texto) lo leería como UTC y podría mostrar el día anterior. */
export function deFecha(fecha: string): Date {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d);
}

/** Primer día de un periodo de `dias` días que termina hoy (incluido). */
export function inicioDe(dias: number, hoy: string): string {
  const d = deFecha(hoy);
  d.setDate(d.getDate() - dias + 1);
  return aFecha(d);
}

/**
 * Saldo y ganancia acumulada entre `desde` y `hasta`, ambos incluidos: un punto con el saldo de apertura,
 * uno después de cada movimiento y uno por cada día sin movimientos.
 */
export function calcular(movimientos: Movimiento[], desde: string, hasta: string) {
  const porDia = new Map<string, Movimiento[]>();
  let saldo = 0;
  let ganado = 0;
  let gastado = 0;
  // ponytail: no se guarda la hora; dentro de un día van en el orden en que se registraron (id)
  for (const m of [...movimientos].sort((a, b) => a.id - b.id)) {
    if (m.fecha < desde) saldo += m.tipo === 'entrada' ? m.monto : -m.monto;
    else if (m.fecha <= hasta) porDia.set(m.fecha, [...(porDia.get(m.fecha) ?? []), m]);
  }
  const puntos: Punto[] = [{ fecha: desde, saldo, ganado }];
  for (const d = deFecha(desde); aFecha(d) <= hasta; d.setDate(d.getDate() + 1)) {
    const fecha = aFecha(d);
    const delDia = porDia.get(fecha);
    if (!delDia && fecha !== desde) puntos.push({ fecha, saldo, ganado });
    for (const m of delDia ?? []) {
      saldo += m.tipo === 'entrada' ? m.monto : -m.monto;
      if (m.cuenta && m.tipo === 'entrada') ganado += m.monto;
      if (m.cuenta && m.tipo === 'salida') gastado += m.monto;
      puntos.push({ fecha, saldo, ganado });
    }
  }
  return { puntos, ganado, gastado };
}

/** Lo ganado (`entrada`) o gastado (`salida`) entre `desde` y `hasta`, por categoría y de mayor a menor. Suma lo mismo que `calcular`. */
export function porCategoria(movimientos: Movimiento[], desde: string, hasta: string, tipo: Tipo): [string, number][] {
  const suma = new Map<string, number>();
  for (const m of movimientos) {
    if (m.cuenta && m.tipo === tipo && m.fecha >= desde && m.fecha <= hasta) suma.set(m.categoria, (suma.get(m.categoria) ?? 0) + m.monto);
  }
  return [...suma].sort((a, b) => b[1] - a[1]);
}

/**
 * Línea de la gráfica: curvas suaves en vez de escalones. Promedia cada punto con sus vecinos y luego
 * traza una cúbica monótona, así que nunca se pasa por encima ni por debajo de los valores reales.
 * `yDe(i)` da la altura de la curva en el dato `i`.
 */
export function trazo(valores: number[], ancho: number, techo: number, piso: number) {
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const y = (v: number) => (max === min ? (techo + piso) / 2 : piso - ((v - min) / (max - min)) * (piso - techo));

  // Entre 2 y 365 puntos: un solo día se dibuja como línea plana y varios años no saturan el teléfono.
  const n = Math.min(Math.max(valores.length, 2), 365);
  const indice = (i: number) => Math.round((i * (valores.length - 1)) / (n - 1));
  const crudos = Array.from({ length: n }, (_, i) => y(valores[indice(i)]));

  // Suavizado gaussiano de ancho fijo en pantalla (~1/36 del ancho): con pocos puntos casi no actúa,
  // así una entrada y una salida del mismo día se ven subir y bajar; con muchos, quita el serrucho.
  const sigma = n / 36;
  const radio = Math.ceil(sigma * 3);
  const pesos = Array.from({ length: 2 * radio + 1 }, (_, k) => Math.exp(-((k - radio) ** 2) / (2 * sigma * sigma)));
  const total = pesos.reduce((a, b) => a + b, 0);
  const ys = crudos.map((_, i) =>
    pesos.reduce((suma, p, k) => suma + p * crudos[Math.min(Math.max(i + k - radio, 0), n - 1)], 0) / total,
  );
  ys[n - 1] = crudos[n - 1]; // el último punto es el saldo real de hoy

  const dx = ancho / (n - 1);
  const pendiente = (i: number) => {
    if (i === 0) return ys[1] - ys[0];
    if (i === n - 1) return ys[i] - ys[i - 1];
    const a = ys[i] - ys[i - 1];
    const b = ys[i + 1] - ys[i];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  let d = `M0,${ys[0]}`;
  for (let i = 1; i < n; i++) {
    const x = i * dx;
    d += `C${x - (2 * dx) / 3},${ys[i - 1] + pendiente(i - 1) / 3} ${x - dx / 3},${ys[i] - pendiente(i) / 3} ${x},${ys[i]}`;
  }
  const yDe = (i: number) => ys[valores.length < 2 ? 0 : Math.round((i * (n - 1)) / (valores.length - 1))];
  return { d, yDe };
}
