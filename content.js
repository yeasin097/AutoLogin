// Quick Re-Login: re-signs you in to Google automatically on this PC.
// Settings live in chrome.storage.local only (never synced, never sent anywhere).

(async function () {
  const { email = "", password = "", enabled = true } =
    await chrome.storage.local.get(["email", "password", "enabled"]);
  if (!enabled || !email) return;

  const target = email.trim().toLowerCase();
  const GMAIL = "https://mail.google.com/mail/u/0/";

  // Avoid loops: act at most once per step every 20 seconds in this tab.
  function once(step) {
    const key = "qrl_" + step;
    const last = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - last < 20000) return false;
    sessionStorage.setItem(key, String(Date.now()));
    return true;
  }

  // 1) Signed-out Gmail landing page -> go straight to sign-in for your account.
  const host = location.hostname;
  if ((host === "www.google.com" && location.pathname.startsWith("/gmail")) ||
      (host === "workspace.google.com" && location.pathname.includes("gmail"))) {
    if (once("landing")) {
      location.href =
        "https://accounts.google.com/AccountChooser?continue=" +
        encodeURIComponent(GMAIL) + "&login_hint=" + encodeURIComponent(target);
    }
    return;
  }

  if (host !== "accounts.google.com") return;

  function tryStep() {
    // 2) Account chooser: click your account.
    const chooser = document.querySelector(
      `[data-identifier="${CSS.escape(target)}"], [data-email="${CSS.escape(target)}"]`
    );
    if (chooser && once("chooser")) {
      chooser.click();
      return true;
    }

    // 3) Email entry page: fill email and press Next.
    const idInput = document.querySelector('#identifierId, input[type="email"][name="identifier"]');
    if (idInput && idInput.offsetParent !== null && once("identifier")) {
      idInput.focus();
      idInput.value = target;
      idInput.dispatchEvent(new Event("input", { bubbles: true }));
      const next = document.querySelector("#identifierNext button, #identifierNext");
      setTimeout(() => next && next.click(), 300);
      return true;
    }

    // 4) Password page: fill the saved password and press Next.
    //    Tried only ONCE per tab session, so a wrong/changed password can't
    //    hammer Google and lock the account.
    const pw = document.querySelector('input[name="Passwd"], input[type="password"]');
    if (pw && pw.offsetParent !== null && !sessionStorage.getItem("qrl_pw_done")) {
      sessionStorage.setItem("qrl_pw_done", "1");
      pw.focus();
      if (!password) return true; // no password saved: just focus the box
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      setter.call(pw, password);
      pw.dispatchEvent(new Event("input", { bubbles: true }));
      pw.dispatchEvent(new Event("change", { bubbles: true }));
      const next = document.querySelector("#passwordNext button, #passwordNext");
      setTimeout(() => next && next.click(), 400);
      return true;
    }
    return false;
  }

  tryStep();
  // Google's sign-in is a single-page app; watch for each step appearing.
  const obs = new MutationObserver(() => tryStep());
  obs.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(() => obs.disconnect(), 60000);
})();
