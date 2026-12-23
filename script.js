const numberInput = document.getElementById("numberInput");
const amountInput = document.getElementById("amountInput");
const statusMessage = document.getElementById("statusMessage");
const actionButtons = document.querySelectorAll(".os-btn");

const MIN_DIGITS = 11;
const MAX_DIGITS = 12;
const LENGTH_REGEX = /^\d{11,12}$/;
const BD_MOBILE_REGEX = /^01[3-9]\d{8,9}$/;

function triggerNothingRipple(button, event) {
  const rect = button.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const ripple = document.createElement("span");

  ripple.className = "os-ripple";
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
  ripple.style.top = `${event.clientY - rect.top - size / 2}px`;

  button.appendChild(ripple);
  ripple.addEventListener("animationend", () => ripple.remove());

  button.classList.add("is-pressed");
  setTimeout(() => button.classList.remove("is-pressed"), 140);

  if (navigator.vibrate) {
    navigator.vibrate(12);
  }
}

function showStatus(text, type = "") {
  statusMessage.textContent = text;
  statusMessage.className = type ? `status-message ${type}` : "status-message";
}

function getCleanNumber() {
  return numberInput.value.replace(/\D/g, "");
}

function getNumberError(digits) {
  if (!digits) {
    return "[ERROR] কমপক্ষে 11 সংখ্যার নাম্বার লিখুন";
  }
  if (digits.length < MIN_DIGITS) {
    return `[ERROR] কমপক্ষে 11 সংখ্যার নাম্বার লিখুন (${digits.length}/11).`;
  }
  if (digits.length > MAX_DIGITS) {
    return `[ERROR] সর্বোচ্চ 12 সংখ্যার নাম্বার গ্রহণযোগ্য (${digits.length}/12).`;
  }
  if (!LENGTH_REGEX.test(digits)) {
    return "[ERROR] শুধু ফোন নম্বর গ্রহণযোগ্য";
  }
  if (!BD_MOBILE_REGEX.test(digits)) {
    return "[ERROR] ভুল নাম্বার! শুধুমাত্র বাংলাদেশি নাম্বার গ্রহণযোগ্য";
  }
  return "";
}

function syncButtonState() {
  const digits = getCleanNumber();
  const isValid = !getNumberError(digits);

  actionButtons.forEach((btn) => {
    btn.classList.toggle("is-locked", !isValid);
    btn.setAttribute("aria-disabled", String(!isValid));
  });
}

function buildUssdCode(action, number, amount) {
  if (action === "Cash In") {
    return `*322*1*${number}*${amount}*2580*0#`;
  }
  return `*322*2*${number}*${amount}*0#`;
}

syncButtonState();

numberInput.addEventListener("input", () => {
  const rawDigits = getCleanNumber();
  const wasOverMax = rawDigits.length > MAX_DIGITS;
  const digitsOnly = rawDigits.slice(0, MAX_DIGITS);

  if (numberInput.value !== digitsOnly) {
    numberInput.value = digitsOnly;
  }

  const error = getNumberError(digitsOnly);
  syncButtonState();

  if (!digitsOnly) {
    showStatus("");
  } else if (wasOverMax) {
    showStatus("[ERROR] সর্বোচ্চ 12 সংখ্যার নাম্বার গ্রহণযোগ্য (max 12).", "is-error");
  } else if (error) {
    showStatus(error, "is-error");
  } else {
    showStatus(`[READY] সঠিক ${digitsOnly.length}-সংখ্যার নাম্বার`, "is-success");
  }
});

actionButtons.forEach((btn) => {
  btn.addEventListener("click", (event) => {
    const number = getCleanNumber();
    const numberError = getNumberError(number);

    if (numberError) {
      showStatus(numberError, "is-error");
      syncButtonState();
      numberInput.focus();
      if (navigator.vibrate) {
        navigator.vibrate([25, 40, 25]);
      }
      return;
    }

    triggerNothingRipple(btn, event);

    const action = btn.dataset.action;
    const amountRaw = amountInput.value.trim();
    const amount = Number(amountRaw);

    if (!amountRaw || Number.isNaN(amount) || amount <= 0) {
      showStatus("[ERROR] Enter a valid amount.", "is-error");
      amountInput.focus();
      return;
    }

    const formattedAmount = Number.isInteger(amount)
      ? String(amount)
      : String(amount);

    const ussd = buildUssdCode(action, number, formattedAmount);
    const dialUrl = `tel:${encodeURIComponent(ussd)}`;

    showStatus(`[DIALING] ${ussd}`, "is-success");

    numberInput.value = "";
    amountInput.value = "";
    syncButtonState();

    window.location.href = dialUrl;
  });
});
