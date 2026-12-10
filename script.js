const CONFIG = {
  brandName: "СеверХод",
  city: "Усинск",
  address: "ул. Промышленная, 14, бокс 3",
  hours: "Пн–Сб, 09:00–20:00",
  phoneRaw: "+79000000000",
  phoneDisplay: "+7 (900) 000-00-00",
  telegramUrl: "https://t.me",
  webhookUrl: ""
};

const PRESETS = {
  remzona: {
    brandName: "Rem zona",
    city: "Ухта",
    address: "Печорская ул., 36",
    hours: "Ежедневно, 09:00–19:00"
  },
  oktanp: {
    brandName: "Октан+",
    city: "Усинск",
    address: "ул. Промышленная, 21а",
    hours: "с 09:00"
  },
  oktan: {
    brandName: "Октан",
    city: "Усинск",
    address: "ул. Луговая, 59"
  },
  kaskad: {
    brandName: "КАСКАД",
    city: "Усинск",
    address: "Магистральная ул., 5"
  }
};

const params = new URLSearchParams(window.location.search);

const preset = PRESETS[params.get("s")];
if (preset) Object.assign(CONFIG, preset);

if (params.get("name")) CONFIG.brandName = params.get("name");
if (params.get("city")) CONFIG.city = params.get("city");
if (params.get("addr")) CONFIG.address = params.get("addr");
if (params.get("hours")) CONFIG.hours = params.get("hours");

if (params.get("phone")) {
  const digits = params.get("phone").replace(/\D/g, "");
  if (digits.length === 11) {
    const normalized = digits.startsWith("8") ? `7${digits.slice(1)}` : digits;
    CONFIG.phoneRaw = `+${normalized}`;
    CONFIG.phoneDisplay = `+7 (${normalized.slice(1, 4)}) ${normalized.slice(4, 7)}-${normalized.slice(7, 9)}-${normalized.slice(9, 11)}`;
  }
}

if (params.get("tg")) {
  const tg = params.get("tg").replace(/^@/, "");
  CONFIG.telegramUrl = `https://t.me{tg}`;
}

document.title = `${CONFIG.brandName} — ремонт подвески и развал-схождение`;

const MULTIPLIERS = {
  sedan: 1,
  crossover: 1.2,
  commercial: 1.35
};

const SERVICES = [
  {
    title: "Осмотр подвески на подъёмнике",
    basePrice: 1200,
    duration: "40 мин",
    desc: "Люфты, пыльники, сайлентблоки, тормозные шланги. При ремонте у нас — 0\u00A0₽."
  },
  {
    title: "Развал-схождение (одна ось)",
    basePrice: 2200,
    duration: "45–60 мин",
    desc: "После проверки люфтов. Отдаём распечатку углов до и после регулировки."
  },
  {
    title: "Стойки или втулки стабилизатора",
    basePrice: 1600,
    duration: "40–60 мин",
    desc: "Замена парой. Если крепёж прикипел, согласуем резку до начала."
  },
  {
    title: "Передние амортизаторы (пара)",
    basePrice: 4800,
    duration: "2–3 ч",
    desc: "С проверкой опор, отбойников и пыльников. После работ рекомендуем развал-схождение."
  },
  {
    title: "Ступичный подшипник",
    basePrice: 3200,
    duration: "1,5–2,5 ч",
    desc: "Зависит от конструкции — узел в сборе или перепрессовка на прессе."
  },
  {
    title: "Рычаг или шаровая опора",
    basePrice: 2400,
    duration: "1–2 ч",
    desc: "Финальная затяжка сайлентблоков только под нагрузкой, не на весу."
  }
];

const formatRub = (value) =>
  `${Math.round(value / 100) * 100}`.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0") + "\u00A0₽";

document.querySelectorAll("[data-bind]").forEach((el) => {
  const key = el.dataset.bind;
  if (CONFIG[key]) el.textContent = CONFIG[key];
});

["headerPhone", "mobileCall"].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.href = `tel:${CONFIG.phoneRaw}`;
  if (id === "headerPhone") el.textContent = CONFIG.phoneDisplay;
});

const heroTg = document.getElementById("heroTg");
if (heroTg) heroTg.href = CONFIG.telegramUrl;

const serviceSelect = document.getElementById("serviceSelect");
SERVICES.forEach((item) => {
  const option = document.createElement("option");
  option.value = item.title;
  option.textContent = item.title;
  serviceSelect.append(option);
});

const serviceList = document.getElementById("serviceList");

function renderServices(vehicleKey) {
  const factor = MULTIPLIERS[vehicleKey] || 1;
  serviceList.innerHTML = "";

  SERVICES.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <h3>${item.title}</h3>
      <div class="card__price">от ${formatRub(item.basePrice * factor)}</div>
      <div class="card__meta">В боксе: ${item.duration}</div>
      <p class="card__desc">${item.desc}</p>
      <button class="btn btn--ghost" type="button">Выбрать для расчёта</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      serviceSelect.value = item.title;
      document.getElementById("booking").scrollIntoView({ behavior: "smooth" });
    });

    serviceList.append(card);
  });
}

document.querySelectorAll("[data-vehicle]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-vehicle]").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    renderServices(btn.dataset.vehicle);
  });
});

renderServices("sedan");

const leadForm = document.getElementById("leadForm");
const formStatus = document.getElementById("formStatus");

leadForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(leadForm).entries());

  if (!data.car.trim() || !data.contact.trim()) {
    formStatus.textContent = "Укажите марку авто и контакт для ответа.";
    return;
  }

  if (!CONFIG.webhookUrl) {
    formStatus.textContent = `Заявка на «${data.service}» (${data.car}) не ушла онлайн — позвоните: ${CONFIG.phoneDisplay}`;
    return;
  }

  formStatus.textContent = "Отправляем...";
  try {
    const res = await fetch(CONFIG.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error("HTTP error");
    formStatus.textContent = "Заявка ушла. Ответим с ближайшим окном.";
    leadForm.reset();
  } catch {
    formStatus.textContent = `Не отправилось. Позвоните: ${CONFIG.phoneDisplay}`;
  }
});
