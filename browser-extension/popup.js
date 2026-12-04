const RULESET_ID = "bnkhub_ad_domains";
const toggleButton = document.getElementById("toggleButton");
const statusText = document.getElementById("status");
let isEnabled = false;

const refreshStatus = async () => {
  const enabledRulesets = await chrome.declarativeNetRequest.getEnabledRulesets();
  isEnabled = enabledRulesets.includes(RULESET_ID);
  toggleButton.disabled = false;
  toggleButton.setAttribute("aria-pressed", String(isEnabled));
  toggleButton.textContent = isEnabled ? "إيقاف الحجب" : "تشغيل الحجب";
  statusText.textContent = isEnabled ? "الحجب مفعّل" : "الحجب متوقف";
  statusText.classList.toggle("is-enabled", isEnabled);
};

toggleButton.addEventListener("click", async () => {
  toggleButton.disabled = true;
  statusText.textContent = "جارٍ تحديث الإعداد...";

  try {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: isEnabled ? [] : [RULESET_ID],
      disableRulesetIds: isEnabled ? [RULESET_ID] : [],
    });
    await refreshStatus();
  } catch (error) {
    console.error("Could not update ad blocking rules", error);
    statusText.textContent = "تعذر تحديث الإعداد. أعد تحميل الإضافة وحاول مجددًا.";
    toggleButton.disabled = false;
  }
});

refreshStatus().catch((error) => {
  console.error("Could not read ad blocking status", error);
  statusText.textContent = "تعذر قراءة حالة الحجب.";
});
