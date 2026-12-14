(() => {
  "use strict";

  const ip = "softmc.pl";
  const statusLabel = document.querySelector("#server-status");
  const statusDot = document.querySelector("#server-dot");
  const menuToggle = document.querySelector("#menu-toggle");
  const menu = document.querySelector("#main-nav");
  const toast = document.querySelector("#toast");

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
  }

  document.querySelector("#year").textContent = String(new Date().getFullYear());

  document.querySelector("#copy-ip")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(ip);
      showToast("Skopiowano IP serwera: " + ip);
    } catch {
      const input = document.createElement("textarea");
      input.value = ip;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.append(input);
      input.select();
      document.execCommand("copy");
      input.remove();
      showToast("Skopiowano IP serwera: " + ip);
    }
  });

  menuToggle?.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
    menu?.classList.toggle("is-open", open);
  });
  menu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    menu.classList.remove("is-open");
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Otwórz menu");
  }));

  async function checkServer() {
    try {
      const response = await fetch("https://api.mcsrvstat.us/3/" + encodeURIComponent(ip), { signal: AbortSignal.timeout(6000) });
      if (!response.ok) throw new Error("Status unavailable");
      const data = await response.json();
      if (data.online) {
        statusDot?.classList.add("online");
        statusDot?.classList.remove("offline");
        const players = data.players?.online;
        statusLabel.textContent = Number.isFinite(players) ? "Online • " + players + " graczy" : "Serwer online";
      } else {
        statusDot?.classList.add("offline");
        statusDot?.classList.remove("online");
        statusLabel.textContent = "Serwer chwilowo niedostępny";
      }
    } catch {
      if (statusLabel) statusLabel.textContent = "SOFTMC.PL • JAVA EDITION";
    }
  }
  checkServer();
  window.setInterval(checkServer, 60000);

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.13 });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }
})();
