import Storage from 'expo-sqlite/kv-store';
import { I18nManager, Platform, Settings } from 'react-native';
import type { Moneda } from './datos';

// All user-facing text lives here.
// To add a language: copy `es`, translate it, and add it to `IDIOMAS` at the bottom and to the list in `Ajustes.tsx`.
const en = {
  locale: 'en-US', // how dates are written
  // Title above the total: [words before, the underlined word]
  title: { saldo: ['Your ', 'balance'], ganado: ['Your ', 'earnings'] },
  over: (period: string) => ` over ${period}`,
  overAll: ' over all time',
  between: (from: string, to: string) => `, ${from} – ${to}`,
  switchMetric: 'Switches between balance and earnings',
  earned: 'Earned',
  spent: 'Spent',
  currency: 'Currency',
  currencyHelp: 'Each currency keeps its own balance, chart and loans. Nothing is converted.',
  currencies: {
    USD: 'US dollar', MXN: 'Mexican peso', EUR: 'Euro', CAD: 'Canadian dollar', GBP: 'British pound',
    AUD: 'Australian dollar', BRL: 'Brazilian real', COP: 'Colombian peso', ARS: 'Argentine peso',
    PEN: 'Peruvian sol', GTQ: 'Guatemalan quetzal', DOP: 'Dominican peso', INR: 'Indian rupee', PHP: 'Philippine peso',
  } satisfies Record<Moneda, string>,
  periods: { '7D': '7D', '30D': '30D', '90D': '90D', '1Y': '1Y' },
  all: 'All',
  custom: 'Custom',
  customTitle: 'Custom range',
  from: 'From',
  to: 'To',
  apply: 'Apply',
  transactions: 'Transactions',
  empty: 'No transactions yet.\nTap Money in and start with the cash you already have (choose Other).',
  editTitle: 'Edit',
  type: { entrada: 'Money in', salida: 'Money out' },
  kind: {
    entrada: { normal: 'Earnings', abono: 'Repayment', otro: 'Other' },
    salida: { normal: 'Expense', prestamo: 'Loan', otro: 'Other' },
  },
  kindHelp: {
    abono: 'Someone paying back a loan. Not counted as earnings.',
    prestamo: 'Money you lend. Not counted as spending.',
    otro: {
      entrada: 'Cash you already had. Not counted as earnings.',
      salida: 'Money you only moved, like a bank deposit. Not counted as spending.',
    },
  },
  who: 'Who is it for?',
  whoPlaceholder: 'Name',
  whoMissing: 'Enter who you are lending to',
  whichLoan: 'Which loan?',
  noLoans: 'Nobody owes you money right now.',
  loanMissing: 'Choose the loan being repaid',
  left: (amount: string) => `${amount} left`,
  leftOf: (left: string, total: string) => `${left} left of ${total}`,
  loanTo: (name: string) => `Loan to ${name}`,
  repaymentFrom: (name: string) => `Repayment from ${name}`,
  owed: 'Owed to you',
  addRepayment: 'Add repayment',
  amount: 'Amount',
  note: 'Note (optional)',
  notePlaceholder: 'Anything you want to remember',
  category: 'Category (optional)',
  categoryPlaceholder: 'Type your own',
  noCategory: 'No category',
  byCategory: { entrada: 'Earned by category', salida: 'Spent by category' },
  byCategoryHint: 'Shows it by category',
  nothingInPeriod: 'Nothing in this period.',
  close: 'Close',
  date: 'Date',
  notCounted: { entrada: 'Not counted as earnings', salida: 'Not counted as spending' },
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  confirmDelete: 'Delete this transaction?',
  confirmDeleteLoan: 'Delete this loan and its repayments?',
  cannotUndo: 'This can’t be undone.',
  invalidAmount: 'Enter an amount greater than zero, like 85.50',
  error: 'Something went wrong',
  settings: 'Settings',
  language: 'Language',
  languageAuto: 'Same as the phone',
  deleteAll: 'Delete all data',
  confirmDeleteAll: 'Delete all data?',
  deleteAllHelp: 'Every transaction and loan, in every currency and section, will be deleted. This can’t be undone.',
  mainSection: 'Main',
  newSection: 'New section',
  editSection: 'Edit section',
  sectionName: 'Name',
  sectionPlaceholder: 'Rentals, shop, savings…',
  sectionHelp: 'Each section has its own balance, chart, transactions and loans.',
  sectionNameMissing: 'Enter a name',
  sectionHint: 'Tap again to rename or delete it',
  deleteSection: 'Delete section',
  confirmDeleteSection: (name: string) => `Delete ${name} and all its transactions?`,
};

const es: typeof en = {
  locale: 'es-MX',
  title: { saldo: ['Tu ', 'saldo'], ganado: ['Tus ', 'ganancias'] },
  over: (period) => ` en ${period}`,
  overAll: ' desde el inicio',
  between: (from, to) => `, ${from} – ${to}`,
  switchMetric: 'Cambia entre saldo y ganancias',
  earned: 'Ganado',
  spent: 'Gastado',
  currency: 'Moneda',
  currencyHelp: 'Cada moneda lleva su propio saldo, gráfica y préstamos. No se convierte nada.',
  currencies: {
    USD: 'Dólar estadounidense', MXN: 'Peso mexicano', EUR: 'Euro', CAD: 'Dólar canadiense', GBP: 'Libra esterlina',
    AUD: 'Dólar australiano', BRL: 'Real brasileño', COP: 'Peso colombiano', ARS: 'Peso argentino',
    PEN: 'Sol peruano', GTQ: 'Quetzal guatemalteco', DOP: 'Peso dominicano', INR: 'Rupia india', PHP: 'Peso filipino',
  },
  periods: { '7D': '7D', '30D': '30D', '90D': '90D', '1Y': '1A' },
  all: 'Todo',
  custom: 'Rango',
  customTitle: 'Rango de fechas',
  from: 'Desde',
  to: 'Hasta',
  apply: 'Aplicar',
  transactions: 'Movimientos',
  empty: 'Aún no hay movimientos.\nToca Entrada y empieza con el efectivo que ya tienes (elige Otro).',
  editTitle: 'Editar',
  type: { entrada: 'Entrada', salida: 'Salida' },
  kind: {
    entrada: { normal: 'Ganancia', abono: 'Abono', otro: 'Otro' },
    salida: { normal: 'Gasto', prestamo: 'Préstamo', otro: 'Otro' },
  },
  kindHelp: {
    abono: 'Alguien te paga un préstamo. No cuenta como ganancia.',
    prestamo: 'Dinero que prestas. No cuenta como gasto.',
    otro: {
      entrada: 'Efectivo que ya tenías. No cuenta como ganancia.',
      salida: 'Dinero que solo moviste, como un depósito al banco. No cuenta como gasto.',
    },
  },
  who: '¿A quién le prestas?',
  whoPlaceholder: 'Nombre',
  whoMissing: 'Escribe a quién le prestas',
  whichLoan: '¿Cuál préstamo?',
  noLoans: 'Nadie te debe dinero ahora.',
  loanMissing: 'Elige el préstamo que te están pagando',
  left: (amount) => `faltan ${amount}`,
  leftOf: (left, total) => `faltan ${left} de ${total}`,
  loanTo: (name) => `Préstamo a ${name}`,
  repaymentFrom: (name) => `Abono de ${name}`,
  owed: 'Te deben',
  addRepayment: 'Abonar',
  amount: 'Monto',
  note: 'Nota (opcional)',
  notePlaceholder: 'Lo que quieras recordar',
  category: 'Categoría (opcional)',
  categoryPlaceholder: 'Escribe la tuya',
  noCategory: 'Sin categoría',
  byCategory: { entrada: 'Ganado por categoría', salida: 'Gastado por categoría' },
  byCategoryHint: 'Lo muestra por categoría',
  nothingInPeriod: 'Nada en este periodo.',
  close: 'Cerrar',
  date: 'Fecha',
  notCounted: { entrada: 'No cuenta como ganancia', salida: 'No cuenta como gasto' },
  save: 'Guardar',
  cancel: 'Cancelar',
  delete: 'Borrar',
  confirmDelete: '¿Borrar este movimiento?',
  confirmDeleteLoan: '¿Borrar este préstamo y sus abonos?',
  cannotUndo: 'No se puede deshacer.',
  invalidAmount: 'Escribe un monto mayor que cero, como 85.50',
  error: 'Algo salió mal',
  settings: 'Configuración',
  language: 'Idioma',
  languageAuto: 'El del teléfono',
  deleteAll: 'Borrar todos los datos',
  confirmDeleteAll: '¿Borrar todos los datos?',
  deleteAllHelp: 'Se borrarán todos los movimientos y préstamos, de todas las monedas y apartados. No se puede deshacer.',
  mainSection: 'Principal',
  newSection: 'Nuevo apartado',
  editSection: 'Editar apartado',
  sectionName: 'Nombre',
  sectionPlaceholder: 'Rentas, tienda, ahorro…',
  sectionHelp: 'Cada apartado lleva su propio saldo, gráfica, movimientos y préstamos.',
  sectionNameMissing: 'Escribe un nombre',
  sectionHint: 'Toca de nuevo para cambiarle el nombre o borrarlo',
  deleteSection: 'Borrar apartado',
  confirmDeleteSection: (name) => `¿Borrar ${name} y todos sus movimientos?`,
};

// El idioma es el que se elige en Configuración; si no se eligió ninguno, el del teléfono:
// español si está en español, inglés en cualquier otro caso.
// ponytail: el del teléfono se lee con lo que ya trae React Native (expo-localization pediría otro build).
// Las cifras siguen con el formato 1,234.50 en ambos idiomas, que es el de México y Estados Unidos.
const IDIOMAS = { en, es };
export type Idioma = keyof typeof IDIOMAS;

const lengua: unknown =
  Platform.OS === 'ios' ? (Settings.get('AppleLanguages') as unknown[] | undefined)?.[0]
  : I18nManager.getConstants().localeIdentifier;
const delTelefono: Idioma = typeof lengua === 'string' && lengua.toLowerCase().startsWith('es') ? 'es' : 'en';

/** El idioma elegido en Configuración, o null si sigue al teléfono. */
export function idiomaElegido(): Idioma | null {
  const guardado = Storage.getItemSync('idioma');
  return guardado === 'en' || guardado === 'es' ? guardado : null;
}

// Un solo objeto que se rellena con el idioma en uso: quien ya lo importó ve los textos nuevos al volver a pintar.
export const t = { ...IDIOMAS[idiomaElegido() ?? delTelefono] };

/** Guarda el idioma (null: el del teléfono) y cambia los textos. Hay que volver a pintar la pantalla después. */
export function elegirIdioma(idioma: Idioma | null) {
  if (idioma) Storage.setItemSync('idioma', idioma);
  else Storage.removeItemSync('idioma');
  Object.assign(t, IDIOMAS[idioma ?? delTelefono]);
}

// País del teléfono en dos letras (MX, US…) o undefined si no se sabe. De "es_MX", "en-US" o "zh-Hans_CN" sale MX, US y CN.
const region: unknown = Platform.OS === 'ios' ? Settings.get('AppleLocale') : I18nManager.getConstants().localeIdentifier;
export const pais = typeof region === 'string' ? /[_-]([A-Z]{2})(?![A-Za-z])/.exec(region)?.[1] : undefined;
