// npm test: el esquema se prueba contra el SQLite que trae Node.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { aCentavos, aFecha, aTexto, calcular, deFecha, inicioDe, MIGRACIONES, monedaDePais, porCategoria, prestamos, trazo, type Movimiento } from './datos.ts';

test('montos', () => {
  const casos: [string, number | null][] = [
    ['12', 1200], ['12.5', 1250], ['12,50', 1250], ['1,234', 123400], ['1,234.50', 123450],
    ['$ 80.05', 8005], ['.5', 50], ['12.', 1200], ['0.29', 29], ['1234567.89', 123456789],
    ['', null], ['0', null], ['.', null], ['abc', null], ['-5', null], ['1.234', null], ['1.2.3', null],
    ['12,34,567', null], ['1234567890', null],
  ];
  for (const [texto, esperado] of casos) assert.equal(aCentavos(texto), esperado, `"${texto}"`);
  assert.equal(aTexto(123450, 'USD'), '$1,234.50');
  assert.equal(aTexto(-5, 'MXN'), '-$0.05');
  assert.equal(aTexto(99, 'EUR'), '€0.99');
  assert.equal(aTexto(150000, 'PEN'), 'S/1,500.00');
  assert.deepEqual(['MX', 'US', 'ES', 'JP', undefined].map(monedaDePais), ['MXN', 'USD', 'EUR', 'USD', 'USD']);
});

test('fechas en hora local', () => {
  assert.equal(aFecha(deFecha('2026-12-17')), '2026-12-17');
  assert.equal(aFecha(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(inicioDe(7, '2026-12-17'), '2026-12-11');
  assert.equal(inicioDe(30, '2028-03-01'), '2028-02-01'); // año bisiesto
});

test('la base migra versión por versión y rechaza datos inválidos', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(MIGRACIONES[0]);
  db.exec("INSERT INTO movimientos (moneda, tipo, monto, fecha) VALUES ('USD', 'entrada', 500, '2026-12-01')"); // dato de la versión 1
  for (const sql of MIGRACIONES.slice(1)) db.exec(sql);
  assert.deepEqual({ ...db.prepare('SELECT persona, prestamo_id, categoria, apartado, monto FROM movimientos').get() }, { persona: null, prestamo_id: null, categoria: '', apartado: 1, monto: 500 });
  assert.deepEqual(db.prepare('SELECT * FROM apartados').all().map((f) => ({ ...f })), [{ id: 1, nombre: '' }]); // lo que ya había queda en el primer apartado

  const meter = db.prepare("INSERT INTO movimientos (moneda, tipo, monto, fecha, persona) VALUES (?, 'salida', ?, '2026-12-01', 'Ana')");
  meter.run('USD', 1);
  assert.throws(() => meter.run('USD', -1));
  assert.throws(() => meter.run('dólares', 1));

  // Borrar un préstamo se lleva sus abonos y nada más (misma consulta que borrar()).
  db.exec("INSERT INTO movimientos (moneda, tipo, monto, fecha, prestamo_id) VALUES ('USD', 'entrada', 1, '2026-12-02', 2)");
  db.prepare('DELETE FROM movimientos WHERE id = ?1 OR prestamo_id = ?1').run(2);
  assert.deepEqual(db.prepare('SELECT id FROM movimientos').all().map((f) => f.id), [1]);
});

const mov = (tipo: 'entrada' | 'salida', monto: number, fecha: string, cuenta: 0 | 1 = 1): Movimiento =>
  ({ id: 0, moneda: 'USD', nota: '', categoria: '', apartado: 1, tipo, monto, fecha, cuenta, persona: null, prestamo_id: null });

test('saldo, ganado y gastado por periodo', () => {
  const movs = [
    mov('entrada', 50000, '2026-12-01', 0), // saldo inicial: no es ganancia
    mov('entrada', 12050, '2026-12-01'),
    mov('entrada', 8000, '2026-12-04'),
    mov('salida', 2000, '2026-12-03'),
    mov('salida', 30000, '2026-12-03', 0), // depósito al banco: no es gasto
    mov('entrada', 9900, '2026-11-30'), // antes del periodo: solo suma al saldo
    mov('entrada', 777, '2026-12-05'), // después del periodo: no cuenta
  ];
  assert.deepEqual(calcular(movs, '2026-12-01', '2026-12-04'), {
    ganado: 20050,
    gastado: 2000,
    puntos: [
      { fecha: '2026-12-01', saldo: 9900, ganado: 0 }, // apertura: lo que había antes del periodo
      { fecha: '2026-12-01', saldo: 59900, ganado: 0 },
      { fecha: '2026-12-01', saldo: 71950, ganado: 12050 },
      { fecha: '2026-12-02', saldo: 71950, ganado: 12050 }, // día sin movimientos
      { fecha: '2026-12-03', saldo: 69950, ganado: 12050 },
      { fecha: '2026-12-03', saldo: 39950, ganado: 12050 },
      { fecha: '2026-12-04', saldo: 47950, ganado: 20050 },
    ],
  });
  // Por categoría: solo lo que cuenta y cae en el periodo; suma lo mismo que `ganado`.
  const conCategoria = movs.map((m, i) => ({ ...m, categoria: ['', 'Propinas', 'Sueldo', 'Comida', 'Banco', 'Propinas', 'Propinas'][i] }));
  assert.deepEqual(porCategoria(conCategoria, '2026-12-01', '2026-12-04', 'entrada'), [['Propinas', 12050], ['Sueldo', 8000]]);
  assert.deepEqual(porCategoria(conCategoria, '2026-12-01', '2026-12-04', 'salida'), [['Comida', 2000]]);
  // Entrada y salida el mismo día: la línea sube y baja. Dentro del día manda el orden de registro (id).
  const hoy = [{ ...mov('salida', 4000, '2026-12-01'), id: 2 }, { ...mov('entrada', 10000, '2026-12-01'), id: 1 }];
  assert.deepEqual(calcular(hoy, '2026-12-01', '2026-12-01').puntos.map((p) => p.saldo), [0, 10000, 6000]);
  // Cruza los dos cambios de horario sin repetir ni saltar días.
  const fechas = calcular([], '2026-01-01', '2026-12-31').puntos.map((p) => p.fecha);
  assert.deepEqual([fechas.length, new Set(fechas).size], [365, 365]);
});

test('la línea de la gráfica no inventa picos', () => {
  for (const valores of [[5], [0, 0, 0], [5, 5, 1, 1, 9, 7, 7], Array.from({ length: 2000 }, (_, i) => (i * 37) % 101)]) {
    const { d, yDe } = trazo(valores, 300, 10, 100);
    const numeros = d.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);
    const ys = numeros.filter((_, i) => i % 2 === 1);
    assert.ok(numeros.every(Number.isFinite));
    assert.ok(ys.every((y) => y >= 10 - 1e-6 && y <= 100 + 1e-6), String(valores.slice(0, 7)));
    assert.ok(Math.abs(numeros.at(-2)! - 300) < 1e-6);
    assert.ok(valores.every((_, i) => yDe(i) >= 10 - 1e-6 && yDe(i) <= 100 + 1e-6));
    // La curva termina exactamente en el último valor real.
    const [min, max] = [Math.min(...valores), Math.max(...valores)];
    const real = max === min ? 55 : 100 - ((valores.at(-1)! - min) / (max - min)) * 90;
    assert.ok(Math.abs(numeros.at(-1)! - real) < 1e-6);
  }
});

test('préstamos: abonado y lo que falta', () => {
  const movs: Movimiento[] = [
    { ...mov('salida', 20000, '2026-12-01', 0), id: 1, persona: 'Ana' },
    { ...mov('entrada', 5000, '2026-12-05', 0), id: 2, prestamo_id: 1 },
    { ...mov('entrada', 2500, '2026-12-09', 0), id: 3, prestamo_id: 1 },
    { ...mov('salida', 1000, '2026-12-02', 0), id: 4, persona: 'Luis' },
    { ...mov('entrada', 1500, '2026-12-03', 0), id: 5, prestamo_id: 4 }, // pagó de más: no queda saldo negativo
    { ...mov('entrada', 9999, '2026-12-03'), id: 6 }, // ganancia normal: no es préstamo
  ];
  assert.deepEqual(prestamos(movs).map((p) => [p.persona, p.pagado, p.resta]), [['Ana', 7500, 12500], ['Luis', 1500, 0]]);
  // Los préstamos y abonos mueven el efectivo pero no son ganancia ni gasto.
  const { ganado, gastado, puntos } = calcular(movs, '2026-12-01', '2026-12-09');
  assert.deepEqual([ganado, gastado, puntos.at(-1)!.saldo], [9999, 0, 9999 - 20000 + 7500 - 1000 + 1500]);
});
