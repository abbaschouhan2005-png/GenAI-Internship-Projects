document.querySelectorAll("[data-shape]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.runtime.sendMessage({ type: "CTF_LAUNCH_FROM_POPUP", tabId: tab.id, shape: btn.dataset.shape });
      window.close();
    }
  });
});
