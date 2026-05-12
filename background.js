// background.js — Recipient Domain Checker v2.3
// Rules:
//   1. Ignore all @fresa.io and @fresatechnologies.com recipients completely
//   2. If To is all internal (fresa) and CC/BCC has ANY external → always warn
//   3. Count domains across ALL external recipients (To + CC + BCC combined)
//   4. Find the majority domain by count
//   5. Clear majority matches To → flag only CC/BCC outliers → "These addresses look different :"
//   6. To domain != CC domain (majority flip or tie) → warn with mismatch message

browser.compose.onBeforeSend.addListener(async (tab, details) => {

  const IGNORED_DOMAINS = ["fresa.io", "fresatechnologies.com"];

  const isDomainIgnored = (recipient) => {
    const match = recipient.match(/@([\w.-]+)/);
    if (!match) return true;
    return IGNORED_DOMAINS.includes(match[1].toLowerCase());
  };

  const getDomain = (recipient) => {
    const match = recipient.match(/@([\w.-]+)/);
    return match ? match[1].toLowerCase() : null;
  };

  // Step 1: Separate To vs CC+BCC, strip ignored domains
  const externalTo    = (details.to  || []).filter(r => !isDomainIgnored(r));
  const externalCcBcc = [
    ...(details.cc  || []),
    ...(details.bcc || [])
  ].filter(r => !isDomainIgnored(r));

  // No external CC/BCC → nothing to warn about
  if (externalCcBcc.length === 0) return;

  // Step 2: Special case — To is ALL internal (fresa) but CC has external(s)
  // → Always warn regardless of count
  if (externalTo.length === 0) {
    // All To recipients are internal, but CC/BCC has external addresses → warn
    return showWarning(tab, externalCcBcc,
      "The recipient domains in To and CC/BCC do not match. Please verify before sending.");
  }

  // Step 3: Count domains across ALL externals (To + CC/BCC)
  const allExternal = [...externalTo, ...externalCcBcc];

  const domainCount = {};
  for (const r of allExternal) {
    const d = getDomain(r);
    if (d) domainCount[d] = (domainCount[d] || 0) + 1;
  }

  const uniqueDomains = Object.keys(domainCount);

  // Only 1 unique domain across everyone → no warning
  if (uniqueDomains.length <= 1) return;

  // Step 4: Find majority domain by count
  const maxCount       = Math.max(...uniqueDomains.map(d => domainCount[d]));
  const topDomains     = uniqueDomains.filter(d => domainCount[d] === maxCount);
  const isTie          = topDomains.length > 1;
  const majorityDomain = isTie ? null : topDomains[0];

  // Step 5: Get To domains set
  const toDomainSet   = new Set(externalTo.map(getDomain).filter(Boolean));
  const ccDomains     = new Set(externalCcBcc.map(getDomain).filter(Boolean));
  const toMatchesCC   = [...toDomainSet].some(d => ccDomains.has(d));
  const majorityInTo  = majorityDomain && toDomainSet.has(majorityDomain);

  let toShow    = [];
  let labelText = "";

  if (!toMatchesCC || (!majorityInTo && !isTie)) {
    // Case A: To and CC domains are completely different OR majority is in CC not To
    toShow    = externalCcBcc;
    labelText = "The recipient domains in To and CC/BCC do not match. Please verify before sending.";
  } else {
    // Case B: Clear majority in To → flag only CC/BCC outliers
    toShow = externalCcBcc.filter(r => {
      const d = getDomain(r);
      return d && !toDomainSet.has(d);
    });
    labelText = "These addresses look different :";
  }

  if (toShow.length === 0) return;

  return showWarning(tab, toShow, labelText);
});

// ── Shared warning dialog function ───────────────────────────────────────────
async function showWarning(tab, addresses, labelText) {
  try {
    const results = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      func: (addresses, label) => {
        return new Promise((resolve) => {

          // ── Overlay ────────────────────────────────────────────────────
          const overlay = document.createElement("div");
          overlay.style.cssText = `
            position: fixed; inset: 0; z-index: 2147483647;
            background: rgba(0,0,0,0.55);
            display: flex; align-items: center; justify-content: center;
            font-family: -apple-system, "Segoe UI", Arial, sans-serif;
          `;

          // ── Dialog ─────────────────────────────────────────────────────
          const dialog = document.createElement("div");
          dialog.style.cssText = `
            background: #1e1e1e; border: 1px solid #444; border-radius: 6px;
            width: 390px; box-shadow: 0 8px 30px rgba(0,0,0,0.7); overflow: hidden;
          `;

          // ── Title bar ──────────────────────────────────────────────────
          const titleBar = document.createElement("div");
          titleBar.style.cssText = `
            background: #2b2b2b; padding: 9px 14px; border-bottom: 1px solid #3a3a3a;
            display: flex; align-items: center; gap: 7px;
          `;
          titleBar.innerHTML = `
            <span style="font-size:14px;">&#9888;&#65039;</span>
            <span style="font-size:12px; font-weight:600; color:#cccccc;">Warning</span>
          `;

          // ── Body ───────────────────────────────────────────────────────
          const body = document.createElement("div");
          body.style.cssText = `padding: 14px 16px 10px 16px;`;

          const diffLabel = document.createElement("div");
          diffLabel.style.cssText = `font-size: 13px; color: #cccccc; margin-bottom: 6px;`;
          diffLabel.textContent = label;

          const addrBlock = document.createElement("div");
          addrBlock.style.cssText = `margin-bottom: 12px;`;
          addresses.forEach(addr => {
            const item = document.createElement("div");
            item.style.cssText = `font-size: 13px; color: #cccccc; padding: 1px 0 1px 6px;`;
            item.textContent = "\u2022 " + addr;
            addrBlock.appendChild(item);
          });

          const question = document.createElement("div");
          question.style.cssText = `font-size: 13px; color: #cccccc;`;
          question.textContent = "Do you want to send anyway?";

          body.appendChild(diffLabel);
          body.appendChild(addrBlock);
          body.appendChild(question);

          // ── Button row ─────────────────────────────────────────────────
          const btnRow = document.createElement("div");
          btnRow.style.cssText = `
            display: flex; justify-content: flex-end;
            gap: 8px; padding: 10px 16px 14px 16px;
          `;

          const btnYes = document.createElement("button");
          btnYes.textContent = "Yes";
          btnYes.style.cssText = `
            padding: 5px 20px; border-radius: 4px; border: 1px solid #555;
            background: #3a3a3a; color: #dddddd; font-size: 13px; cursor: pointer;
          `;
          btnYes.addEventListener("mouseover", () => btnYes.style.background = "#4a4a4a");
          btnYes.addEventListener("mouseout",  () => btnYes.style.background = "#3a3a3a");

          const btnNo = document.createElement("button");
          btnNo.textContent = "No";
          btnNo.style.cssText = `
            padding: 5px 20px; border-radius: 4px; border: none;
            background: #0078d4; color: #ffffff; font-size: 13px; font-weight: 600; cursor: pointer;
          `;
          btnNo.addEventListener("mouseover", () => btnNo.style.background = "#006cbd");
          btnNo.addEventListener("mouseout",  () => btnNo.style.background = "#0078d4");

          const onKey = (e) => {
            if (e.key === "Enter" || e.key === "Escape") {
              e.preventDefault();
              cleanup(false);
            }
          };
          document.addEventListener("keydown", onKey, true);

          function cleanup(confirmed) {
            document.removeEventListener("keydown", onKey, true);
            document.body.removeChild(overlay);
            resolve(confirmed);
          }

          btnYes.addEventListener("click", () => cleanup(true));
          btnNo.addEventListener("click",  () => cleanup(false));

          btnRow.appendChild(btnYes);
          btnRow.appendChild(btnNo);
          dialog.appendChild(titleBar);
          dialog.appendChild(body);
          dialog.appendChild(btnRow);
          overlay.appendChild(dialog);
          document.body.appendChild(overlay);

          requestAnimationFrame(() => btnNo.focus());
        });
      },
      args: [addresses, labelText]
    });

    const userConfirmed = results && results[0] && results[0].result;
    if (!userConfirmed) return { cancel: true };

  } catch (err) {
    console.error("Recipient Domain Checker error:", err);
  }
}
