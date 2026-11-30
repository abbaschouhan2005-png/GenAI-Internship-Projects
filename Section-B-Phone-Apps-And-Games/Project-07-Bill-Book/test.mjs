import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const BillCore = require("./js/bill-core.js");
const OfflineQR = require("./js/qr-encoder.js");

// Hand-verify 5 different bills (quantities, discounts, taxes)
const bill1 = BillCore.calculateBillTotals([{ unitPrice: 120, qty: 1 }, { unitPrice: 165, qty: 1 }], 0, 0);
assert.equal(bill1.total, 285);

const bill2 = BillCore.calculateBillTotals([{ unitPrice: 100, qty: 3 }], 10, 5); // 300 - 30 = 270; +5% = 283.5
assert.equal(bill2.total, 283.5);

const bill3 = BillCore.calculateBillTotals([{ unitPrice: 48, qty: 5 }], 0, 18); // 240 + 18% = 283.2
assert.equal(bill3.total, 283.2);

const bill4 = BillCore.calculateBillTotals([{ unitPrice: 240, qty: 2 }, { unitPrice: 55, qty: 4 }], 5, 12); // 700 - 35 = 665; +12% = 744.8
assert.equal(bill4.total, 744.8);

const bill5 = BillCore.calculateBillTotals([{ unitPrice: 99.5, qty: 2 }], 0, 0);
assert.equal(bill5.total, 199);

// Verify UPI URI and offline QR matrix generation
const upiUri = BillCore.buildUpiUri({ upiId: "sharma@upi", shopName: "Sharma Stores", amount: bill1.total, billNumber: 104 });
assert.equal(upiUri, "upi://pay?pa=sharma%40upi&pn=Sharma%20Stores&am=285.00&cu=INR&tn=Bill%20%23104");

const mat = OfflineQR.encodeMatrix(upiUri);
assert.ok(mat.length >= 29 && mat.length % 2 === 1, "QR matrix should be valid odd module grid");
assert.equal(mat[0][0], 1, "Top-left finder pattern corner must be dark");
assert.equal(mat[0][mat.length - 1], 1, "Top-right finder pattern corner must be dark");

// Daily sales total check
const sales = BillCore.computeDailySales(
  [
    { createdAt: "2026-11-30T10:00:00Z", total: 285 },
    { createdAt: "2026-11-30T11:00:00Z", total: 640 },
    { createdAt: "2026-11-29T18:00:00Z", total: 915 },
  ],
  "2026-11-30"
);
assert.equal(sales, 925);

console.log("ALL PROJECT 07 BILL BOOK TESTS PASSED!");
