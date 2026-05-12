// compose.js — Injected into the compose window
// Listens for warning message from background script and shows dialog

browser.runtime.onMessage.addListener((msg) => {
  if (msg.action === "showWarning") {
    const userConfirmed = window.confirm(msg.message);
    return Promise.resolve({ cancel: !userConfirmed });
  }
});
