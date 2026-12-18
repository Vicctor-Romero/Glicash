<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="logo/logotipo-claro.svg">
    <img src="logo/logotipo.svg" alt="Glicash" width="340">
  </picture>
</p>

<h3 align="center">Track your cash. Watch it grow.</h3>

<p align="center">
  A private cash tracker for people who get paid in cash.<br>
  No ads, no account, no cloud. Your numbers never leave your phone.
</p>

<p align="center">
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white">
  <img alt="React Native 0.88" src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Storage: SQLite on device" src="https://img.shields.io/badge/storage-SQLite%20on%20device-74CB9C">
  <img alt="Status: in development" src="https://img.shields.io/badge/status-in%20development-FF9C8A">
</p>

<p align="center">
  <img src="docs/home.png" alt="Home screen: balance chart, money owed to you and recent transactions" width="270">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/money-out.png" alt="Money out form with Expense, Loan and Other" width="270">
</p>

## Why Glicash

If you work for tips, your income arrives in small amounts, in cash, every day. A month later it is hard to say how much you actually made.

Most money apps answer that question with ads, sign-up screens and bank connections. Glicash does one thing: you tell it what came in and what went out, and it shows you how much you earned over any period and how your cash is growing.

## Features

- **Balance or earnings, your choice.** Tap the title to switch between how much cash you have and how much you earned.
- **Any period.** 7 days, 30 days, 90 days, a year, all time, or a custom date range.
- **A chart you can touch.** Slide your finger across it to see the exact amount on any day.
- **Two buttons.** Money in and Money out. Adding a transaction takes a few seconds.
- **Loans.** Lend money to someone, record partial repayments, and see who still owes you and how much.
- **Honest totals.** Cash you already had, bank deposits and loans move your balance without counting as earnings or spending.
- **Liquid Glass** controls on iOS 26 and later.

## Private by design

- No account and no sign-up.
- No ads and no analytics.
- No server. Everything is stored in a SQLite database on your device.
- Works offline, always.

## Built with

| | |
|---|---|
| App | [Expo](https://expo.dev) SDK 58, React Native 0.88, TypeScript |
| Storage | `expo-sqlite`, with versioned migrations |
| Chart | `react-native-svg` and a hand-written smooth monotone curve, no chart library |
| UI | `expo-glass-effect` for Liquid Glass, native date pickers |

Money is stored as integer cents, so totals never drift from rounding. The balance is always computed from the transactions and never stored.

## Run it locally

You need Node 22.18 or later.

```bash
git clone https://github.com/Vicctor-Romero/Glicash.git
cd Glicash
npm install
npx expo start
```

Open it in Expo Go, or press `i` for the iOS simulator.

```bash
npm test           # money, dates, migrations, loans and the chart curve
npx tsc --noEmit   # type check
```

## Project layout

```
App.tsx          Home screen
src/datos.ts     Database, money and date helpers, period totals, chart curve
src/*.tsx        Chart, forms, sheets and glass controls
src/textos.ts    Every user-facing string, in one place for translation
logo/            Logo and icon masters (SVG)
```

## Roadmap

- [ ] Backup and restore to a file (Google Drive, iCloud Drive or anywhere else)
- [ ] More currencies, each with its own balance and chart
- [ ] Spanish
- [ ] Android testing
- [ ] App Store and Google Play release

## Status

Glicash is in active development and is not on the stores yet. It runs on iOS today.

## License

The code is released under the [MIT License](LICENSE). The Glicash name and logo are not part of that license: please use your own if you publish a version of this app.

---

<p align="center">
  <img src="logo/simbolo.svg" alt="" width="56"><br>
  Part of the <a href="https://glidocs.com">Glidocs</a> family.
</p>
