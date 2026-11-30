(() => {
  const STORE_KEY = "billbook-offline-store-v1";
  const { calculateBillTotals, buildUpiUri, computeDailySales } = window.BillCore;

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  function loadStore() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (parsed && parsed.shop) return parsed;
    } catch (_) {}
    return {
      shop: { name: "Sharma Stores", upiId: "sharmastores@upi", phone: "+91 98765 00000" },
      nextBillNumber: 101,
      catalog: [
        { name: "Rice 2 kg", price: 120 },
        { name: "Oil 1 L", price: 165 },
        { name: "Atta 5 kg", price: 240 },
        { name: "Sugar 1 kg", price: 48 },
        { name: "Tea 250 g", price: 110 },
      ],
      bills: [],
    };
  }

  let store = loadStore();
  let cart = [];
  let activeReceiptBill = null;

  const els = {
    shopHeaderName: document.getElementById("shopHeaderName"),
    editShopBtn: document.getElementById("editShopBtn"),
    newBillView: document.getElementById("newBillView"),
    historyView: document.getElementById("historyView"),
    billNumLabel: document.getElementById("billNumLabel"),
    catalogChips: document.getElementById("catalogChips"),
    custItemName: document.getElementById("custItemName"),
    custItemPrice: document.getElementById("custItemPrice"),
    addCustomItemBtn: document.getElementById("addCustomItemBtn"),
    billItemsList: document.getElementById("billItemsList"),
    discountInput: document.getElementById("discountInput"),
    taxInput: document.getElementById("taxInput"),
    totalsSummary: document.getElementById("totalsSummary"),
    generateBillBtn: document.getElementById("generateBillBtn"),
    receiptCard: document.getElementById("receiptCard"),
    receiptPreview: document.getElementById("receiptPreview"),
    qrCanvas: document.getElementById("qrCanvas"),
    upiLinkText: document.getElementById("upiLinkText"),
    shareWhatsAppBtn: document.getElementById("shareWhatsAppBtn"),
    downloadReceiptBtn: document.getElementById("downloadReceiptBtn"),
    todaySalesVal: document.getElementById("todaySalesVal"),
    todayBillCount: document.getElementById("todayBillCount"),
    historyList: document.getElementById("historyList"),
    shopModal: document.getElementById("shopModal"),
    closeShopModal: document.getElementById("closeShopModal"),
    shopNameInp: document.getElementById("shopNameInp"),
    shopUpiInp: document.getElementById("shopUpiInp"),
    shopPhoneInp: document.getElementById("shopPhoneInp"),
    catalogEditor: document.getElementById("catalogEditor"),
    newCatName: document.getElementById("newCatName"),
    newCatPrice: document.getElementById("newCatPrice"),
    addCatBtn: document.getElementById("addCatBtn"),
    saveShopBtn: document.getElementById("saveShopBtn"),
  };

  function persist() {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  }

  function addItemToCart(name, unitPrice) {
    const existing = cart.find((c) => c.name === name && c.unitPrice === unitPrice);
    if (existing) existing.qty += 1;
    else cart.push({ name, unitPrice: Number(unitPrice), qty: 1 });
    renderCart();
  }

  function renderCatalog() {
    els.shopHeaderName.textContent = store.shop.name;
    els.billNumLabel.textContent = `Bill #${store.nextBillNumber}`;
    els.catalogChips.innerHTML = "";
    store.catalog.forEach((it) => {
      const btn = document.createElement("button");
      btn.className = "chip-btn";
      btn.textContent = `${it.name} · ₹${it.price}`;
      btn.addEventListener("click", () => addItemToCart(it.name, it.price));
      els.catalogChips.appendChild(btn);
    });
  }

  function renderCart() {
    els.billItemsList.innerHTML = "";
    if (!cart.length) {
      els.billItemsList.innerHTML = `<div class="muted">Tap an item above to start this bill.</div>`;
    } else {
      cart.forEach((it, idx) => {
        const row = document.createElement("div");
        row.className = "bill-row";
        row.innerHTML = `
          <div><strong>${it.name}</strong><div class="muted">₹${it.unitPrice} each</div></div>
          <div class="qty-box">
            <button data-act="dec">−</button>
            <span>${it.qty}</span>
            <button data-act="inc">+</button>
          </div>
          <strong>₹${(it.qty * it.unitPrice).toFixed(2)}</strong>
          <button class="btn btn-sm" data-act="del">✕</button>
        `;
        row.querySelector('[data-act="dec"]').addEventListener("click", () => {
          it.qty -= 1;
          if (it.qty <= 0) cart.splice(idx, 1);
          renderCart();
        });
        row.querySelector('[data-act="inc"]').addEventListener("click", () => {
          it.qty += 1;
          renderCart();
        });
        row.querySelector('[data-act="del"]').addEventListener("click", () => {
          cart.splice(idx, 1);
          renderCart();
        });
        els.billItemsList.appendChild(row);
      });
    }

    const totals = calculateBillTotals(cart, els.discountInput.value, els.taxInput.value);
    els.totalsSummary.innerHTML = `
      <div class="tot-line"><span>Subtotal</span><span>₹${totals.subtotal.toFixed(2)}</span></div>
      <div class="tot-line"><span>Discount (${els.discountInput.value || 0}%)</span><span>−₹${totals.discountAmount.toFixed(2)}</span></div>
      <div class="tot-line"><span>Tax / GST (${els.taxInput.value || 0}%)</span><span>+₹${totals.taxAmount.toFixed(2)}</span></div>
      <div class="tot-line tot-grand"><span>Total</span><span>₹${totals.total.toFixed(2)}</span></div>
    `;
  }

  function drawQrToCanvas(canvas, uri) {
    const mat = window.OfflineQR.encodeMatrix(uri);
    const quiet = 3;
    const n = mat.length + quiet * 2;
    const cell = Math.floor(canvas.width / n);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const offset = Math.floor((canvas.width - n * cell) / 2);
    ctx.fillStyle = "#000000";
    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < mat.length; c++) {
        if (mat[r][c] === 1) {
          ctx.fillRect(offset + (c + quiet) * cell, offset + (r + quiet) * cell, cell, cell);
        }
      }
    }
  }

  function showReceipt(bill) {
    activeReceiptBill = bill;
    els.receiptCard.hidden = false;
    els.receiptPreview.innerHTML = `
      <div class="tot-line"><strong>${bill.shopName}</strong><strong>#${bill.billNumber}</strong></div>
      <div class="muted" style="margin-bottom:8px;">${new Date(bill.createdAt).toLocaleString()}</div>
      ${bill.items.map((it) => `<div class="tot-line"><span>${it.name} × ${it.qty}</span><span>₹${(it.qty * it.unitPrice).toFixed(2)}</span></div>`).join("")}
      <div class="tot-line tot-grand"><span>Total Payable</span><span>₹${bill.total.toFixed(2)}</span></div>
    `;
    const uri = buildUpiUri({
      upiId: bill.upiId,
      shopName: bill.shopName,
      amount: bill.total,
      billNumber: bill.billNumber,
    });
    drawQrToCanvas(els.qrCanvas, uri);
    els.upiLinkText.textContent = uri;
    els.receiptCard.scrollIntoView({ behavior: "smooth" });
  }

  async function renderReceiptPngBlob(bill) {
    const c = document.createElement("canvas");
    c.width = 560;
    c.height = 460 + bill.items.length * 32;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = "#111827";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(bill.shopName, 28, 46);
    ctx.font = "16px sans-serif";
    ctx.fillStyle = "#6b7280";
    ctx.fillText(`Bill #${bill.billNumber} · ${new Date(bill.createdAt).toLocaleDateString()}`, 28, 72);

    let y = 112;
    ctx.fillStyle = "#111827";
    ctx.font = "17px sans-serif";
    bill.items.forEach((it) => {
      ctx.fillText(`${it.name} × ${it.qty}`, 28, y);
      ctx.fillText(`₹${(it.qty * it.unitPrice).toFixed(2)}`, 420, y);
      y += 30;
    });

    y += 10;
    ctx.strokeStyle = "#d1d5db";
    ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(532, y); ctx.stroke();
    y += 32;
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(`Total: ₹${bill.total.toFixed(2)}`, 28, y);

    // Draw embedded UPI QR centered below
    ctx.drawImage(els.qrCanvas, (c.width - 210) / 2, y + 20, 210, 210);
    ctx.font = "14px sans-serif";
    ctx.fillStyle = "#4b5563";
    ctx.fillText(`Scan with any UPI app (${bill.upiId})`, 140, y + 252);

    return new Promise((res) => c.toBlob(res, "image/png"));
  }

  function renderHistory() {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const todayTotal = computeDailySales(store.bills, todayPrefix);
    const todayCount = store.bills.filter((b) => b.createdAt.startsWith(todayPrefix)).length;
    els.todaySalesVal.textContent = `₹${todayTotal.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
    els.todayBillCount.textContent = `${todayCount} bill(s) today · ${store.bills.length} total saved offline`;

    els.historyList.innerHTML = "";
    if (!store.bills.length) {
      els.historyList.innerHTML = `<div class="muted">No saved bills yet.</div>`;
      return;
    }
    store.bills.forEach((b) => {
      const row = document.createElement("div");
      row.className = "hist-row";
      row.innerHTML = `
        <div><strong>#${b.billNumber}</strong> · ${b.items.length} item(s)<div class="muted">${new Date(b.createdAt).toLocaleString()}</div></div>
        <strong>₹${b.total.toFixed(2)}</strong>
      `;
      row.addEventListener("click", () => {
        document.querySelector('[data-tab="newBill"]').click();
        showReceipt(b);
      });
      els.historyList.appendChild(row);
    });
  }

  // Events
  document.querySelectorAll(".tab").forEach((t) => {
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
      const target = t.dataset.tab;
      els.newBillView.hidden = target !== "newBill";
      els.historyView.hidden = target !== "history";
      if (target === "history") renderHistory();
    });
  });

  els.addCustomItemBtn.addEventListener("click", () => {
    const name = els.custItemName.value.trim();
    const price = Number(els.custItemPrice.value);
    if (!name || !Number.isFinite(price) || price <= 0) return;
    addItemToCart(name, price);
    els.custItemName.value = "";
    els.custItemPrice.value = "";
  });

  [els.discountInput, els.taxInput].forEach((i) => i.addEventListener("input", renderCart));

  els.generateBillBtn.addEventListener("click", () => {
    if (!cart.length) return alert("Add at least one item to the bill.");
    const totals = calculateBillTotals(cart, els.discountInput.value, els.taxInput.value);
    const bill = {
      billNumber: store.nextBillNumber++,
      shopName: store.shop.name,
      upiId: store.shop.upiId,
      createdAt: new Date().toISOString(),
      items: cart.map((c) => ({ ...c })),
      ...totals,
    };
    store.bills.unshift(bill);
    persist();
    if (window.InternshipDB) {
      window.InternshipDB.save("project-07", "bills", `bill-${bill.billNumber}`, bill);
    }
    cart = [];
    renderCatalog();
    renderCart();
    showReceipt(bill);
  });

  els.downloadReceiptBtn.addEventListener("click", async () => {
    if (!activeReceiptBill) return;
    const blob = await renderReceiptPngBlob(activeReceiptBill);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bill-${activeReceiptBill.billNumber}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  });

  els.shareWhatsAppBtn.addEventListener("click", async () => {
    if (!activeReceiptBill) return;
    const blob = await renderReceiptPngBlob(activeReceiptBill);
    const file = new File([blob], `bill-${activeReceiptBill.billNumber}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `${activeReceiptBill.shopName} Bill #${activeReceiptBill.billNumber}`,
        text: `Bill #${activeReceiptBill.billNumber} · Total ₹${activeReceiptBill.total.toFixed(2)}`,
        files: [file],
      });
    } else {
      els.downloadReceiptBtn.click();
      alert("Receipt PNG downloaded! Attach it directly in WhatsApp.");
    }
  });

  // Shop modal
  function renderCatalogEditor() {
    els.catalogEditor.innerHTML = "";
    store.catalog.forEach((it, idx) => {
      const row = document.createElement("div");
      row.className = "cat-edit-row";
      row.innerHTML = `<span>${it.name} · ₹${it.price}</span><button class="btn btn-sm">Remove</button>`;
      row.querySelector("button").addEventListener("click", () => {
        store.catalog.splice(idx, 1);
        renderCatalogEditor();
      });
      els.catalogEditor.appendChild(row);
    });
  }

  els.editShopBtn.addEventListener("click", () => {
    els.shopNameInp.value = store.shop.name;
    els.shopUpiInp.value = store.shop.upiId;
    els.shopPhoneInp.value = store.shop.phone || "";
    renderCatalogEditor();
    els.shopModal.classList.add("open");
  });
  els.closeShopModal.addEventListener("click", () => els.shopModal.classList.remove("open"));

  els.addCatBtn.addEventListener("click", () => {
    const n = els.newCatName.value.trim();
    const p = Number(els.newCatPrice.value);
    if (!n || !Number.isFinite(p) || p <= 0) return;
    store.catalog.push({ name: n, price: p });
    els.newCatName.value = "";
    els.newCatPrice.value = "";
    renderCatalogEditor();
  });

  els.saveShopBtn.addEventListener("click", () => {
    store.shop.name = els.shopNameInp.value.trim() || "My Shop";
    store.shop.upiId = els.shopUpiInp.value.trim() || "shop@upi";
    store.shop.phone = els.shopPhoneInp.value.trim();
    persist();
    renderCatalog();
    els.shopModal.classList.remove("open");
  });

  renderCatalog();
  renderCart();
})();
