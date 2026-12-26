import assert from "node:assert/strict";
import { validateBarcodeInput } from "../src/features/products/barcodeValidation.ts";
import { formatUSD } from "../src/lib/currency.ts";

assert.deepEqual(validateBarcodeInput("036000291452\r\n"), {
  ok: true,
  barcode: "036000291452",
});
for (const invalid of ["", "036000291453", "A B", "A".repeat(65)]) {
  assert.equal(validateBarcodeInput(invalid).ok, false);
}
for (const length of [63, 64]) {
  assert.equal(validateBarcodeInput("A".repeat(length)).ok, true);
}

for (const value of [-5.25, 0, 0.005, 123456.789]) {
  assert.equal(formatUSD(value), value.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  }));
}
console.log("Barcode and currency checks passed.");
