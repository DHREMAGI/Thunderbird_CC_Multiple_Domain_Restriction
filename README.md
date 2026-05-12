# CC Domain Checker — Thunderbird Add-on

Warns the user before sending if CC recipients have mixed email domains.

## How It Works

1. User clicks Send
2. Add-on reads all CC addresses
3. Extracts and counts domains (e.g. abc.io × 3, ghi.io × 1)
4. Finds the majority domain
5. If any outlier domain exists → shows a warning popup
6. User can click **OK** to send anyway, or **Cancel** to go back and fix

## Example Warning

```
⚠️ Mixed CC Domains Detected!

Most CC recipients are from: @abc.io

These addresses look different:
  • baru@ghi.io

Do you want to send anyway?
```

---

## Developer: How to Package & Install

### Step 1 — Package the .xpi file
A `.xpi` file is just a ZIP renamed. Run this in the project folder:

**On Mac/Linux:**
```bash
cd Thunderbird_CC_Restriction
zip -r cc-domain-checker.xpi manifest.json background.js compose.js
```

**On Windows (PowerShell):**
```powershell
cd D:\Thunderbird_CC_Restriction
Compress-Archive -Path manifest.json, background.js, compose.js -DestinationPath cc-domain-checker.zip
Rename-Item cc-domain-checker.zip cc-domain-checker.xpi
```

### Step 2 — Install in Thunderbird
1. Open Thunderbird
2. Go to **Tools → Add-ons and Themes**
3. Click the ⚙️ gear icon → **Install Add-on From File...**
4. Select `cc-domain-checker.xpi`
5. Click **Add** on the confirmation prompt

### Step 3 — Test It
1. Open a new compose window
2. Add 2+ CC addresses with different domains (e.g. `a@abc.io`, `b@ghi.io`)
3. Click Send
4. Warning should appear ✅

---

## Files
| File | Purpose |
|------|---------|
| `manifest.json` | Add-on metadata and permissions |
| `background.js` | Domain checking logic + send interception |
| `compose.js` | Shows the warning dialog in compose window |

## Compatibility
- Thunderbird 78.0 and above
