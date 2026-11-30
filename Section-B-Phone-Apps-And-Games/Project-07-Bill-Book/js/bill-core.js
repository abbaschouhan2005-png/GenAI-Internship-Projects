(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BillCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function calculateBillTotals(items, discountPct = 0, taxPct = 0) {
    const subtotal = round2(
      items.reduce((sum, it) => sum + Number(it.qty || 0) * Number(it.unitPrice || 0), 0)
    );
    const disc = round2((subtotal * Math.max(0, Math.min(100, Number(discountPct || 0)))) / 100);
    const taxable = round2(Math.max(0, subtotal - disc));
    const tax = round2((taxable * Math.max(0, Number(taxPct || 0))) / 100);
    const total = round2(taxable + tax);
    return { subtotal, discountAmount: disc, taxable, taxAmount: tax, total };
  }

  function buildUpiUri({ upiId, shopName, amount, billNumber }) {
    const pa = encodeURIComponent(String(upiId || "").trim());
    const pn = encodeURIComponent(String(shopName || "Shop").trim());
    const am = round2(amount).toFixed(2);
    const tn = encodeURIComponent(`Bill #${billNumber}`);
    return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
  }

  function computeDailySales(bills, dateIsoPrefix) {
    return round2(
      bills
        .filter((b) => String(b.createdAt || "").startsWith(dateIsoPrefix))
        .reduce((sum, b) => sum + Number(b.total || 0), 0)
    );
  }

  return {
    round2,
    calculateBillTotals,
    buildUpiUri,
    computeDailySales,
  };
});
