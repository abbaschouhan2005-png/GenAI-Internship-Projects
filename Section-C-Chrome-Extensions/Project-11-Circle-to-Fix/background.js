async function launchDrawingMode(tabId, shape = "circle") {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["ctf-core.js", "overlay.js"],
  });
  await chrome.tabs.sendMessage(tabId, { type: "CTF_START", shape });
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "start-circle-to-fix") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id) launchDrawingMode(tab.id, "circle");
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "CTF_LAUNCH_FROM_POPUP") {
    launchDrawingMode(msg.tabId, msg.shape || "circle").then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.type === "CTF_CAPTURE_TAB") {
    chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: "png" }, (dataUrl) => {
      sendResponse({ dataUrl });
    });
    return true;
  }
});
