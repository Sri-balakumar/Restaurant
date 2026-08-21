# NEXGENN Restaurant

> A restaurant POS on Odoo — tables, orders, payments and kitchen tickets, printing to real
> network printers without an agent on the till.

NEXGENN Restaurant is an [Expo](https://expo.dev) React Native app that runs the floor: open a
table, build an order from the category grid, fire the kitchen ticket, take payment behind a PIN,
and print the receipt. It works in English and Arabic, including right-to-left layout.

The printing is the part worth knowing about. There is **no print agent on the device** — the app
authenticates to Odoo, Odoo renders the ticket and pushes it to the printer over TCP/ESC-POS. That
works for a printer on the same LAN and for one reached through the server, and it means a tablet
can be replaced without reinstalling anything but the app.

```
APK (React Native)  ──session auth──▶  Odoo Server  ──TCP/ESC-POS──▶  KOT Printer
```

## Features

**Service** — tables, category and product browsing, cart, order history, and a dashboard.

**Kitchen** — KOT printing in local or online mode with a queue and a live connection status.
Arabic tickets are rendered as images server-side, so shaping survives printers that cannot do it.

**Payment** — a PIN gate in front of Pay Now, receipt and invoice printing, preset and total-order
discounts, and a Normal Price / Talabat Price toggle for delivery-platform pricing.

**Orders that do not double** — every create carries a client-supplied `pos_reference` as an
idempotency key. If a network timeout hides a create that actually succeeded, the retry returns
the existing order instead of writing a second one.

**Devices** — pairing by QR (scan or display), a device registry, and MAC-address pre-approval in
Odoo so only registered tills can configure themselves.

**Bilingual** — English and Arabic with RTL, remembered across launches.

**Back-office options** — the Home screen also carries Attendance, Audit, Inventory, Purchases,
CRM, Visits and Visit Plans, Market Study, Task Manager, Box Inspection and Vehicle Tracking.

## Tech stack

| | |
|---|---|
| Framework | Expo SDK ~54, React Native 0.81.5 |
| Navigation | React Navigation |
| State | zustand — stores for `auth`, `box`, `currency`, `kitchen`, `language`, `product` |
| Styling | NativeWind (Tailwind for React Native) |
| Networking | axios over Odoo `/web/dataset/call_kw`, session auth from AsyncStorage |
| Device | expo-camera, expo-location, expo-print, react-native-print, react-native-maps |
| Testing | Jest, Detox, Appium + WebdriverIO, plus Python verifiers |

## Odoo backend

All seven modules are in [odoo_module/](odoo_module/) — note the singular folder name — and target
**Odoo 19**.

| Module | Purpose |
|---|---|
| `pos_kot_print_online` | KOT printer, local & online mode with queue, connection status, image-based Arabic support |
| `pos_payment_pin` | Mobile POS payment PIN gate + KOT print (cloud + local printer) |
| `pos_idempotent_create` | Dedupe `pos.order` create by client-supplied `pos_reference` |
| `pos_total_discount` | Apply discount on total order amount from the POS navbar |
| `pos_boshar_discount` | Discount button in the POS top bar with preset percentages |
| `talabat_price_toggle` | Normal Price / Talabat Price toggle in the POS navigation bar |
| `device_login_config` | Pre-register devices by MAC address; only approved devices can configure the app |

`dynamic_invoice_template` must also be installed on the server — it renders the branded receipt
that `pos_kot_print_online` converts to PDF and then to an image.

**If `pos_payment_pin` is already installed**, remove its old KOT models before upgrading. It also
defines `pos.kot.print` and `pos.kot.queue` and will conflict; keep only its `payment_pin`.

Odoo also needs `pymupdf`, `Pillow`, `arabic-reshaper` and `python-bidi` in its Python
environment, plus `libraqm0` for better Arabic shaping. Full recipe in [DEPLOY.md](DEPLOY.md).

## Getting started

**Prerequisites** — Node.js 18+, npm, and a reachable Odoo 19 server with the modules above.

```bash
npm install
npx expo start
```

A till pairs by scanning a QR code, or by displaying one for another device to scan. The device
must already be registered by MAC address in Odoo, or configuration is refused.

## Testing

```bash
npm run detox:build && npm run detox:test    # attached device
npm run detox:build:emu && npm run detox:test:emu
npm run appium:server                        # then, in another shell:
npm run appium:test                          # or :deep / :full
npm run verify:orders                        # tools/verify_apk_orders.py
npm run verify:module                        # tools/check_idempotency_module.py
```

**You do not need a printer to test printing.** [tools/vprinter.py](tools/vprinter.py) and
[tools/fake_printer.js](tools/fake_printer.js) listen on TCP 9100 and save what they receive as a
PNG, so tickets can be inspected exactly as they would print.

## Building

```bash
npm run apk:debug        # gradle assembleDebug
npm run apk:release      # gradle assembleRelease
npm run logcat           # adb logcat, filtered to the app
```

EAS profiles are in [eas.json](eas.json): `preview` (APK), `preview2` (gradle release),
`preview3` (dev client), `preview4` (internal), `production`.

`app.json` is generated — run `npm run generate-app-json` rather than editing it by hand.

Current release: **v2.1.0**, Android package `com.alphalize.restaurant`.

## Project structure

```
src/
  screens/        Splash, Auth, Home (Options + Customer/Services Sections), Tables,
                  Categories, Products, Cart, MyOrders, Dashboard, KPIDashboard,
                  DeviceSetup (QR scan / show), DeviceRegistry, Profile
  api/            config/, endpoints/, services/ (kotService, deviceApi,
                  deviceRegistryApi, odooAuth, generalApi), uploads/, utils/
  stores/         zustand: auth, box, currency, kitchen, language, product
  print/          printReceipt.js
  navigation/ components/ hooks/ utils/ constants/
odoo_module/      the seven Odoo modules
tools/            vprinter.py, fake_printer.js, deploy and verification scripts
e2e/ test/        Detox specs and Appium/WebdriverIO suites
documents/        user manuals and screenshots
android/          native project
```

## Documentation

- [DEPLOY.md](DEPLOY.md) — the deployment guide: Odoo modules, Python libraries, server config,
  app flows, and how to test printing without hardware.
- [documents/App documents/](documents/App%20documents/) — the Restaurant POS user manual in
  `Nexgenn_unblurred` and `Common_blurred` variants, `.docx` and `.pdf`.
- [documents/screenshots/](documents/screenshots/) — captured app screens.
- [docs/legacy-README.md](docs/legacy-README.md) — the previous documentation. It was a generic
  "369ai.Biz" template shared verbatim with another repo and did not describe this app; kept only
  for reference.
