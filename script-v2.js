(() => {
  "use strict";
  document.documentElement.classList.add("js");

  const entry = document.querySelector("#entry-screen");
  const shell = document.querySelector("#site-shell");
  const entryButton = document.querySelector("#entry-open-button");
  const flowerBurst = document.querySelector("#flower-burst");
  const skipLink = document.querySelector(".skip-link");
  let entered = false;
  let opening = false;

  function enterSite(event) {
    if (event) event.preventDefault();
    if (entered || !entry || !shell) return;
    entered = true;
    document.body.classList.remove("intro-locked");
    document.body.classList.add("has-entered");
    shell.setAttribute("aria-hidden", "false");
    entry.classList.add("is-leaving");
    window.setTimeout(() => {
      entry.remove();
      document.querySelector("#site-content")?.focus({ preventScroll: true });
    }, 900);
  }

  function bloomAndEnter() {
    if (opening || entered || !entry || !entryButton || !flowerBurst) return;
    opening = true;
    entryButton.disabled = true;
    entryButton.querySelector(".entry-button-label").textContent = "Witaj w SoftMC";
    entry.classList.add("is-blooming");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      enterSite();
      return;
    }

    const bounds = entryButton.getBoundingClientRect();
    const flowers = ["✿", "❀", "✾", "❋", "✽", "✧", "❁"];
    const flowerHues = [326, 344, 44, 58, 145, 169, 190, 276];
    const amount = 54;
    for (let index = 0; index < amount; index += 1) {
      const particle = document.createElement("span");
      const angle = (Math.PI * 2 * index / amount) + (Math.random() - 0.5) * 0.55;
      const distance = 110 + Math.random() * Math.max(window.innerWidth, window.innerHeight) * 0.53;
      const turn = Math.round(Math.random() * 900 - 450);
      particle.className = "flower-particle";
      particle.textContent = flowers[Math.floor(Math.random() * flowers.length)];
      particle.style.left = `${bounds.left + bounds.width / 2}px`;
      particle.style.top = `${bounds.top + bounds.height / 2}px`;
      particle.style.setProperty("--flower-x", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--flower-y", `${Math.sin(angle) * distance}px`);
      particle.style.setProperty("--flower-mid-x", `${Math.cos(angle) * distance * 0.48}px`);
      particle.style.setProperty("--flower-mid-y", `${Math.sin(angle) * distance * 0.48}px`);
      particle.style.setProperty("--flower-turn", `${turn}deg`);
      particle.style.setProperty("--flower-mid-turn", `${turn * 0.45}deg`);
      particle.style.setProperty("--flower-size", `${22 + Math.random() * 18}px`);
      particle.style.setProperty("--flower-delay", `${Math.random() * 150}ms`);
      particle.style.setProperty("--flower-hue", `${flowerHues[Math.floor(Math.random() * flowerHues.length)]}deg`);
      flowerBurst.append(particle);
      window.setTimeout(() => particle.remove(), 1750);
    }

    window.setTimeout(enterSite, 1370);
  }

  entryButton?.addEventListener("click", bloomAndEnter);
  skipLink?.addEventListener("click", enterSite);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && entry && !entered) enterSite(event);
  });

  const menuButton = document.querySelector("#menu-toggle");
  const navigation = document.querySelector("#main-nav");
  function closeMenu() {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Otwórz menu");
    navigation.classList.remove("is-open");
  }
  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!open));
      menuButton.setAttribute("aria-label", open ? "Otwórz menu" : "Zamknij menu");
      navigation.classList.toggle("is-open", !open);
    });
    navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("click", (event) => {
      if (navigation.classList.contains("is-open") && !navigation.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
    });
    window.addEventListener("resize", () => { if (window.innerWidth > 700) closeMenu(); });
  }

  const toast = document.querySelector("#toast");
  const toastMessage = document.querySelector("#toast-message");
  let toastTimer;
  function showToast(message) {
    if (!toast || !toastMessage) return;
    toastMessage.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
  }
  async function copyText(value) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return;
    }
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Schowek jest niedostępny");
  }
  document.querySelectorAll("[data-copy-ip]").forEach((button) => {
    button.addEventListener("click", async () => {
      const address = button.getAttribute("data-copy-ip") || "softmc.pl";
      try {
        await copyText(address);
        showToast("Skopiowano IP: " + address);
      } catch {
        showToast("Adres serwera: " + address);
      }
    });
  });
  const year = document.querySelector("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  const status = document.querySelector("#server-status");
  const statusCopy = status?.querySelector(".status-copy");
  async function updateServerStatus() {
    if (!status || !statusCopy) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6500);
    try {
      const response = await fetch("https://api.mcsrvstat.us/3/softmc.pl", { signal: controller.signal, cache: "no-store" });
      if (!response.ok) throw new Error("Status niedostępny");
      const server = await response.json();
      if (!server.online) {
        statusCopy.textContent = "Serwer chwilowo offline";
        status.dataset.state = "offline";
        return;
      }
      const players = Math.max(0, Number(server.players?.online) || 0);
      statusCopy.textContent = "Online • " + players + " " + (players === 1 ? "gracz" : "graczy");
      status.dataset.state = "online";
    } catch {
      statusCopy.textContent = "SoftMC.PL • JAVA";
      status.dataset.state = "fallback";
    } finally {
      window.clearTimeout(timeout);
    }
  }
  updateServerStatus();
  window.setInterval(updateServerStatus, 60000);

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", year: "numeric" }).format(date);
  }
  function textNode(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value || "";
    return node;
  }
  function emptyState(message) {
    const article = document.createElement("article");
    article.className = "news-empty";
    article.append(textNode("span", "empty-star", "✳"));
    const copy = document.createElement("div");
    copy.append(textNode("strong", "", "Aktualności i screeny z serwera"));
    copy.append(textNode("p", "", message));
    article.append(copy);
    article.append(textNode("span", "empty-code", "SOFTMC / NEWS"));
    return article;
  }
  function announcementCard(item) {
    const article = document.createElement("article");
    article.className = "news-card";
    const copy = document.createElement("div");
    copy.className = "news-card-copy";
    const meta = document.createElement("div");
    meta.className = "news-meta";
    meta.append(textNode("span", "news-category", item.category || "AKTUALNOŚĆ"));
    meta.append(textNode("span", "", formatDate(item.created_at)));
    copy.append(meta);
    copy.append(textNode("h3", "", item.title));
    copy.append(textNode("p", "", item.body));
    article.append(copy);
    return article;
  }
  function photoCard(item, client) {
    const article = document.createElement("article");
    article.className = "news-card";
    const result = client.storage.from("softmc-gallery").getPublicUrl(item.image_path);
    const image = document.createElement("img");
    image.className = "news-card-image";
    image.src = result.data.publicUrl;
    image.alt = item.caption || "Screen z serwera SoftMC";
    image.loading = "lazy";
    copyImageErrors(image);
    const copy = document.createElement("div");
    copy.className = "news-card-copy";
    const meta = document.createElement("div");
    meta.className = "news-meta";
    meta.append(textNode("span", "news-category", "SCREEN Z SERWERA"));
    meta.append(textNode("span", "", formatDate(item.created_at)));
    copy.append(meta);
    copy.append(textNode("h3", "", item.caption || "Kadr z SoftMC"));
    article.append(image, copy);
    return article;
  }
  function copyImageErrors(image) {
    image.addEventListener("error", () => {
      image.alt = "Zdjęcie nie jest teraz dostępne";
      image.hidden = true;
    }, { once: true });
  }
  function feedNote() {
    const note = document.createElement("div");
    note.className = "news-note";
    note.append(textNode("span", "", "Treści dodaje administracja SoftMC."));
    return note;
  }

  async function loadNews() {
    const grid = document.querySelector("#news-grid");
    if (!grid) return;
    const config = window.SOFTMC_SUPABASE_CONFIG || {};
    if (!/^https:\/\/[^/]+\.supabase\.co\/?$/.test(config.url || "") || !config.anonKey || !window.supabase?.createClient) {
      grid.replaceChildren(emptyState("Gdy administracja doda wpis w panelu, trafi on tutaj."));
      grid.append(feedNote());
      return;
    }
    const client = window.supabase.createClient(config.url, config.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
    try {
      const [announcementResult, photoResult] = await Promise.all([
        client.from("softmc_announcements").select("id,title,body,category,created_at").eq("published", true).order("created_at", { ascending: false }).limit(8),
        client.from("softmc_gallery").select("id,image_path,caption,created_at").order("created_at", { ascending: false }).limit(8)
      ]);
      if (announcementResult.error) throw announcementResult.error;
      if (photoResult.error) throw photoResult.error;
      const items = [
        ...(announcementResult.data || []).map((item) => ({ kind: "announcement", value: item, date: item.created_at })),
        ...(photoResult.data || []).map((item) => ({ kind: "photo", value: item, date: item.created_at }))
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 9);
      grid.replaceChildren();
      if (!items.length) grid.append(emptyState("Na razie nie ma nowych wpisów. Gdy ekipa doda ogłoszenie lub screen, zobaczysz go tutaj."));
      else items.forEach((item) => grid.append(item.kind === "photo" ? photoCard(item.value, client) : announcementCard(item.value)));
      grid.append(feedNote());
    } catch {
      grid.replaceChildren(emptyState("Nie udało się teraz wczytać aktualności. Spróbuj ponownie za chwilę."));
      grid.append(feedNote());
    }
  }
  loadNews();

  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((item) => {
        if (item.isIntersecting) {
          item.target.classList.add("is-visible");
          currentObserver.unobserve(item.target);
        }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll(".world-card,.crew-card,.store-panel,.news-card").forEach((item) => observer.observe(item));
  }
})();
