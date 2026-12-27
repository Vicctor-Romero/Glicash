import { I18nManager, Platform, Settings } from 'react-native';
import type { Moneda } from './datos';

// All user-facing text lives here.
// To add a language: `const es: typeof en = { ... }`, then pick `t` and `idioma` from the device language.
export const idioma = 'en-US';

const en = {
  your: 'Your ',
  balance: 'balance',
  earnings: 'earnings',
  over: (period: string) => ` over ${period}`,
  allTime: 'all time',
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
  notePlaceholder: 'Tips, food, gas…',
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
};

export const t = en;

// País del teléfono en dos letras (MX, US…) o undefined si no se sabe. De "es_MX", "en-US" o "zh-Hans_CN" sale MX, US y CN.
const region: unknown = Platform.OS === 'ios' ? Settings.get('AppleLocale') : I18nManager.getConstants().localeIdentifier;
export const pais = typeof region === 'string' ? /[_-]([A-Z]{2})(?![A-Za-z])/.exec(region)?.[1] : undefined;
