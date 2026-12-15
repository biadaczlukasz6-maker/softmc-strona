(() => {
  "use strict";
  const config = window.SOFTMC_SUPABASE_CONFIG || {};
  const connection = document.querySelector("#connection-status");
  const configAlert = document.querySelector("#config-alert");
  const loginView = document.querySelector("#login-view");
  const dashboard = document.querySelector("#dashboard-view");
  const loginForm = document.querySelector("#login-form");
  const loginMessage = document.querySelector("#login-message");
  const mfaEnrollView = document.querySelector("#mfa-enroll-view");
  const mfaChallengeView = document.querySelector("#mfa-challenge-view");
  const mfaEnrollForm = document.querySelector("#mfa-enroll-form");
  const mfaChallengeForm = document.querySelector("#mfa-challenge-form");
  const mfaEnrollMessage = document.querySelector("#mfa-enroll-message");
  const mfaChallengeMessage = document.querySelector("#mfa-challenge-message");
  const mfaQr = document.querySelector("#mfa-qr");
  const mfaSecret = document.querySelector("#mfa-secret");
  const protectedViews = [loginView, mfaEnrollView, mfaChallengeView, dashboard].filter(Boolean);
  let currentAdminId = null;
  let enrollmentFactorId = "";
  let challengeFactorId = "";
  let pendingChallengeId = "";

  function setConnection(state, label) {
    if (!connection) return;
    connection.dataset.state = state;
    const target = connection.querySelector("strong");
    if (target) target.textContent = label;
  }
  function setMessage(target, message, kind) {
    if (!target) return;
    target.textContent = message || "";
    target.dataset.state = kind || "";
  }
  function busy(form, state, label) {
    const button = form?.querySelector('[type="submit"]');
    if (!button) return;
    if (state) {
      button.disabled = true;
      button.dataset.label = button.textContent;
      button.textContent = label;
    } else {
      button.disabled = false;
      button.textContent = button.dataset.label || button.textContent;
      delete button.dataset.label;
    }
  }
  function showView(view) {
    protectedViews.forEach((item) => { item.hidden = item !== view; });
  }
  function emptyRow(target, text) {
    const element = document.createElement("p");
    element.className = "admin-empty";
    element.textContent = text;
    target.replaceChildren(element);
  }

  const validUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.url || "");
  if (!validUrl || !config.anonKey || !window.supabase?.createClient) {
    setConnection("offline", "Baza SoftMC niepodłączona");
    if (configAlert) configAlert.hidden = false;
    if (loginView) loginView.hidden = true;
    if (dashboard) dashboard.hidden = true;
    return;
  }

  const client = window.supabase.createClient(config.url, config.anonKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
  });
  const announcementsList = document.querySelector("#managed-announcements");
  const galleryList = document.querySelector("#managed-gallery");
  const announcementForm = document.querySelector("#announcement-form");
  const photoForm = document.querySelector("#photo-form");
  const fileInput = document.querySelector("#photo-file");
  async function isAdmin(user) {
    if (!user?.id) return false;
    const result = await client.from("softmc_admins").select("user_id").eq("user_id", user.id).maybeSingle();
    if (result.error) throw result.error;
    return Boolean(result.data);
  }

  async function beginMfaEnrollment() {
    const factors = await client.auth.mfa.listFactors();
    if (factors.error) throw factors.error;
    for (const factor of (factors.data?.totp || []).filter((item) => item.status !== "verified")) {
      const removed = await client.auth.mfa.unenroll({ factorId: factor.id });
      if (removed.error) throw removed.error;
    }
    const enrolled = await client.auth.mfa.enroll({ factorType: "totp", friendlyName: "SoftMC panel" });
    if (enrolled.error) throw enrolled.error;
    enrollmentFactorId = enrolled.data.id;
    if (mfaQr) {
      mfaQr.src = enrolled.data.totp.qr_code;
      mfaQr.alt = "Kod QR do dodania SoftMC do aplikacji uwierzytelniającej";
    }
    if (mfaSecret) mfaSecret.textContent = enrolled.data.totp.secret;
    showView(mfaEnrollView);
    setConnection("loading", "Wymagane włączenie 2FA");
  }

  async function beginMfaChallenge(factor) {
    const challenge = await client.auth.mfa.challenge({ factorId: factor.id });
    if (challenge.error) throw challenge.error;
    challengeFactorId = factor.id;
    pendingChallengeId = challenge.data.id;
    showView(mfaChallengeView);
    setConnection("loading", "Oczekuję na kod 2FA");
  }

  async function showSession(session) {
    if (!session?.user) {
      currentAdminId = null;
      enrollmentFactorId = "";
      challengeFactorId = "";
      pendingChallengeId = "";
      if (configAlert) configAlert.hidden = true;
      showView(loginView);
      setConnection("online", "Połączono z Supabase");
      return;
    }
    currentAdminId = null;
    showView(null);
    setConnection("loading", "Sprawdzam dostęp");
    try {
      if (!(await isAdmin(session.user))) {
        await client.auth.signOut();
        showView(loginView);
        setConnection("online", "Połączono z Supabase");
        setMessage(loginMessage, "To konto nie ma dostępu do panelu SoftMC. Właściciel musi dodać je do listy administracji.", "error");
        return;
      }

      const assurance = await client.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assurance.error) throw assurance.error;
      if (assurance.data.currentLevel === "aal2") {
        currentAdminId = session.user.id;
        if (configAlert) configAlert.hidden = true;
        showView(dashboard);
        setConnection("online", "Panel zabezpieczony 2FA");
        await refreshAll();
        return;
      }

      if (assurance.data.nextLevel === "aal2") {
        const factors = await client.auth.mfa.listFactors();
        if (factors.error) throw factors.error;
        const verifiedFactor = (factors.data?.totp || []).find((item) => item.status === "verified");
        if (verifiedFactor) {
          await beginMfaChallenge(verifiedFactor);
          return;
        }
      }
      await beginMfaEnrollment();
    } catch {
      currentAdminId = null;
      showView(loginView);
      setConnection("offline", "Nie udało się potwierdzić dostępu");
      setMessage(loginMessage, "Nie udało się sprawdzić uprawnień lub skonfigurować 2FA. Sprawdź tabele i ustawienia MFA w Supabase.", "error");
    }
  }

  function dateLabel(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short", year: "numeric" }).format(date);
  }
  function actionButton(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", action);
    return button;
  }
  function announcementRow(item) {
    const row = document.createElement("article");
    row.className = "managed-row";
    const copy = document.createElement("div");
    copy.className = "managed-row-copy";
    const title = document.createElement("strong");
    title.textContent = item.title;
    const meta = document.createElement("small");
    meta.textContent = item.category + " • " + dateLabel(item.created_at) + " • " + (item.published ? "Opublikowane" : "Szkic");
    copy.append(title, meta);
    row.append(copy, actionButton("Usuń", () => deleteAnnouncement(item)));
    return row;
  }
  function galleryRow(item) {
    const card = document.createElement("article");
    card.className = "managed-photo";
    const url = client.storage.from("softmc-gallery").getPublicUrl(item.image_path).data.publicUrl;
    const image = document.createElement("img");
    image.src = url;
    image.alt = item.caption || "Screen SoftMC";
    image.loading = "lazy";
    const caption = document.createElement("span");
    caption.textContent = item.caption || dateLabel(item.created_at);
    card.append(image, caption, actionButton("×", () => deletePhoto(item)));
    return card;
  }

  async function refreshAll() {
    if (!currentAdminId || !announcementsList || !galleryList) return;
    emptyRow(announcementsList, "Wczytuję ogłoszenia…");
    emptyRow(galleryList, "Wczytuję screeny…");
    const results = await Promise.all([
      client.from("softmc_announcements").select("id,title,body,category,published,created_at").order("created_at", { ascending: false }).limit(50),
      client.from("softmc_gallery").select("id,image_path,caption,created_at").order("created_at", { ascending: false }).limit(50)
    ]);
    if (results[0].error || results[1].error) throw results[0].error || results[1].error;
    const announcements = results[0].data || [];
    const photos = results[1].data || [];
    document.querySelector("#stat-announcements").textContent = String(announcements.filter((item) => item.published).length);
    document.querySelector("#stat-photos").textContent = String(photos.length);
    announcementsList.replaceChildren(...(announcements.length ? announcements.map(announcementRow) : [document.createTextNode("Brak ogłoszeń.")]));
    galleryList.replaceChildren(...(photos.length ? photos.map(galleryRow) : [document.createTextNode("Brak screenów.")]));
  }

  async function deleteAnnouncement(item) {
    if (!window.confirm("Usunąć ogłoszenie „" + item.title + "”?")) return;
    const result = await client.from("softmc_announcements").delete().eq("id", item.id);
    if (result.error) {
      window.alert("Nie udało się usunąć ogłoszenia. Sprawdź połączenie z bazą.");
      return;
    }
    await refreshAll();
  }
  async function deletePhoto(item) {
    if (!window.confirm("Usunąć ten screen ze strony SoftMC?")) return;
    const rowResult = await client.from("softmc_gallery").delete().eq("id", item.id);
    if (rowResult.error) {
      window.alert("Nie udało się usunąć wpisu ze zdjęciem.");
      return;
    }
    const fileResult = await client.storage.from("softmc-gallery").remove([item.image_path]);
    if (fileResult.error) window.alert("Wpis usunięto. Plik wymaga sprawdzenia w Supabase Storage.");
    await refreshAll();
  }

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    setMessage(loginMessage, "", "");
    busy(loginForm, true, "Loguję…");
    const values = new FormData(loginForm);
    const result = await client.auth.signInWithPassword({
      email: String(values.get("email") || "").trim(),
      password: String(values.get("password") || "")
    });
    busy(loginForm, false);
    if (result.error) {
      setMessage(loginMessage, "Logowanie nie powiodło się. Sprawdź adres i hasło.", "error");
      return;
    }
    setMessage(loginMessage, "Zalogowano. Sprawdzam uprawnienia…", "success");
    await showSession(result.data.session);
  });

  async function finishMfaStep(factorId, challengeId, code, form, messageTarget) {
    setMessage(messageTarget, "", "");
    const digits = String(code || "").replace(/\D/g, "");
    if (!/^\d{6}$/.test(digits)) {
      setMessage(messageTarget, "Wpisz sześciocyfrowy kod z aplikacji uwierzytelniającej.", "error");
      return;
    }
    busy(form, true, "Sprawdzam kod…");
    try {
      const verified = await client.auth.mfa.verify({ factorId, challengeId, code: digits });
      if (verified.error) {
        setMessage(messageTarget, "Kod jest nieprawidłowy albo wygasł. Sprawdź aplikację i spróbuj ponownie.", "error");
        return;
      }
      const current = await client.auth.getSession();
      if (current.error) throw current.error;
      await showSession(current.data.session);
    } catch {
      setMessage(messageTarget, "Nie udało się potwierdzić kodu. Spróbuj ponownie.", "error");
    } finally {
      busy(form, false);
    }
  }

  mfaEnrollForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = new FormData(mfaEnrollForm).get("code");
    setMessage(mfaEnrollMessage, "", "");
    if (!enrollmentFactorId) {
      setMessage(mfaEnrollMessage, "Odśwież stronę i zaloguj się ponownie, aby rozpocząć konfigurację 2FA.", "error");
      return;
    }
    try {
      const challenge = await client.auth.mfa.challenge({ factorId: enrollmentFactorId });
      if (challenge.error) throw challenge.error;
      await finishMfaStep(enrollmentFactorId, challenge.data.id, code, mfaEnrollForm, mfaEnrollMessage);
      if (mfaEnrollMessage?.dataset.state === "error") return;
      enrollmentFactorId = "";
    } catch {
      setMessage(mfaEnrollMessage, "Nie udało się uruchomić 2FA. Odśwież stronę i spróbuj ponownie.", "error");
    }
  });

  mfaChallengeForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = new FormData(mfaChallengeForm).get("code");
    if (!challengeFactorId || !pendingChallengeId) {
      setMessage(mfaChallengeMessage, "Kod wygasł. Zaloguj się ponownie, aby otrzymać nowy kod.", "error");
      return;
    }
    await finishMfaStep(challengeFactorId, pendingChallengeId, code, mfaChallengeForm, mfaChallengeMessage);
  });

  async function logOutFromMfa() {
    await client.auth.signOut();
    currentAdminId = null;
    enrollmentFactorId = "";
    challengeFactorId = "";
    pendingChallengeId = "";
    showView(loginView);
    setConnection("online", "Połączono z Supabase");
  }
  document.querySelectorAll("[data-mfa-logout]").forEach((button) => button.addEventListener("click", logOutFromMfa));

  announcementForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.querySelector("#announcement-message");
    setMessage(message, "", "");
    busy(announcementForm, true, "Publikuję…");
    const values = new FormData(announcementForm);
    const entry = {
      title: String(values.get("title") || "").trim(),
      body: String(values.get("body") || "").trim(),
      category: String(values.get("category") || "Aktualizacja"),
      published: values.get("published") === "on"
    };
    const result = await client.from("softmc_announcements").insert(entry);
    busy(announcementForm, false);
    if (result.error) {
      setMessage(message, "Nie udało się zapisać wpisu. Sprawdź połączenie i uprawnienia.", "error");
      return;
    }
    announcementForm.reset();
    document.querySelector("#announcement-published").checked = true;
    setMessage(message, "Ogłoszenie dodane. Opublikowane wpisy pojawią się na stronie.", "success");
    await refreshAll();
  });

  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    const label = document.querySelector("#selected-file");
    if (label) label.textContent = file ? file.name + " • " + (file.size / 1024 / 1024).toFixed(2) + " MB" : "Nie wybrano pliku";
  });
  photoForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.querySelector("#photo-message");
    setMessage(message, "", "");
    const file = fileInput?.files?.[0];
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!file || !allowed.includes(file.type) || file.size > 8 * 1024 * 1024) {
      setMessage(message, "Wybierz obraz JPG, PNG lub WebP o rozmiarze do 8 MB.", "error");
      return;
    }
    busy(photoForm, true, "Wysyłam screen…");
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const unique = window.crypto?.randomUUID ? window.crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2);
    const path = unique + "." + extension;
    const upload = await client.storage.from("softmc-gallery").upload(path, file, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false
    });
    if (upload.error) {
      busy(photoForm, false);
      setMessage(message, "Nie udało się wysłać zdjęcia. Sprawdź konfigurację Storage.", "error");
      return;
    }
    const caption = String(new FormData(photoForm).get("caption") || "").trim();
    const insert = await client.from("softmc_gallery").insert({ image_path: path, caption });
    if (insert.error) {
      await client.storage.from("softmc-gallery").remove([path]);
      busy(photoForm, false);
      setMessage(message, "Zdjęcie wysłano, ale nie udało się dodać wpisu. Spróbuj ponownie.", "error");
      return;
    }
    busy(photoForm, false);
    photoForm.reset();
    const label = document.querySelector("#selected-file");
    if (label) label.textContent = "Nie wybrano pliku";
    setMessage(message, "Screen dodany do strony SoftMC.", "success");
    await refreshAll();
  });

  document.querySelector("#logout-button")?.addEventListener("click", async () => {
    const result = await client.auth.signOut();
    if (result.error) {
      window.alert("Nie udało się wylogować.");
      return;
    }
    currentAdminId = null;
    if (dashboard) dashboard.hidden = true;
    if (loginView) loginView.hidden = false;
    setConnection("online", "Połączono z Supabase");
  });

  client.auth.getSession().then(({ data, error }) => {
    if (error) {
      setConnection("offline", "Nie można połączyć");
      if (loginView) loginView.hidden = false;
      setMessage(loginMessage, "Sprawdź dane połączenia Supabase.", "error");
      return;
    }
    return showSession(data.session);
  }).catch(() => {
    setConnection("offline", "Nie można połączyć");
    if (loginView) loginView.hidden = false;
    setMessage(loginMessage, "Sprawdź połączenie i konfigurację Supabase.", "error");
  });
})();
