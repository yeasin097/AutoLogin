const emailEl = document.getElementById("email");
const passwordEl = document.getElementById("password");
const enabledEl = document.getElementById("enabled");
const statusEl = document.getElementById("status");

// Local storage only: never synced to your Google account or other PCs.
chrome.storage.local.get(["email", "password", "enabled"]).then(
  ({ email = "", password = "", enabled = true }) => {
    emailEl.value = email;
    passwordEl.value = password;
    enabledEl.checked = enabled;
  }
);

document.getElementById("save").addEventListener("click", async () => {
  await chrome.storage.local.set({
    email: emailEl.value.trim(),
    password: passwordEl.value,
    enabled: enabledEl.checked,
  });
  statusEl.textContent = "Saved";
  setTimeout(() => (statusEl.textContent = ""), 1500);
});
