# Car check

An OBD2 fault reader for phones. Needs a Bluetooth LE ELM327-type adapter.

- iPhone: open the page in the Bluefy app. Android: use Chrome.
- It only reads, with one exception: `Car.erase()` clears fault codes after the user confirms, and only with the engine off. Everything else is blocked in `obd.js` (`SAFE`).
- Test: `node --test test/*.test.js`
- Private: scans are kept only in the phone's browser. A Content-Security-Policy blocks the page from sending data anywhere.

Open the app: https://diar-maker.github.io/car-scan/
