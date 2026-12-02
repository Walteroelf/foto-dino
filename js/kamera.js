"use strict";
/* Foto-Dino: Kamera wählen, Foto machen, Kopf der Figur erzeugen. Nichts wird gespeichert oder versendet. */
(function () {
  const FD = window.FotoDino;
  const $ = id => document.getElementById(id);
  const sektion = $("kamera"), video = $("video"), buehne = $("buehne");
  const KREIS = 0.78;           // Anteil der Bildhöhe, den der Kreis einnimmt (wie in style.css)
  const AUSGABE = 160;          // Kantenlänge des gespeicherten Kopfes in Pixeln
  let strom = null, zoom = 1, foto = null, nummer = 0;

  function setZustand(z, text) {
    sektion.dataset.zustand = z;
    const t = $("fehlertext");
    t.hidden = !text; t.textContent = text || "";
    $("kameraTitel").textContent = z === "foto" ? "Gefällt dir das Foto?" : "Dein Foto";
    $("hilfe").textContent = z === "foto" ? "Wenn ja, dann „Los geht’s“. Sonst „Nochmal“."
      : "Stell dich in den Kreis. Dann tippe auf „Foto machen“. Du hast 3 Sekunden.";
    $("ergebnis").hidden = z !== "foto";
  }

  function stopKamera() {
    if (strom) strom.getTracks().forEach(t => t.stop());
    strom = null; video.srcObject = null;
  }

  async function starteKamera(deviceId) {
    stopKamera();
    setZustand("laedt");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setZustand("fehler", "Diese Seite darf die Kamera nicht benutzen. Sie muss mit https:// geöffnet sein. Du kannst trotzdem ohne Foto spielen oder ein Bild aus einer Datei nehmen.");
      return;
    }
    const maße = { width: { ideal: 1280 }, height: { ideal: 720 } };
    try {
      strom = await navigator.mediaDevices.getUserMedia({ audio: false, video: deviceId ? Object.assign({ deviceId: { exact: deviceId } }, maße) : maße });
    } catch (e) {
      if (deviceId) return starteKamera("");          // gemerkte Kamera gibt es nicht mehr: Standard nehmen
      const verboten = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
      setZustand("fehler", verboten
        ? "Die Kamera ist nicht erlaubt. Erlaube sie im Browser (Schloss neben der Adresse) und lade die Seite neu."
        : "Es wurde keine Kamera gefunden. Du kannst ohne Foto spielen oder ein Bild aus einer Datei nehmen.");
      return;
    }
    video.srcObject = strom;
    try { await video.play(); } catch (e) { /* autoplay reicht */ }
    await new Promise(ok => { if (video.videoWidth) ok(); else video.addEventListener("loadedmetadata", ok, { once: true }); });
    buehne.style.setProperty("--verhaeltnis", String(video.videoWidth / video.videoHeight));
    await fuelleListe();
    setZustand("live");
  }

  async function fuelleListe() {
    const wahl = $("kameraWahl");
    let geraete = [];
    try { geraete = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "videoinput"); } catch (e) { /* leer */ }
    wahl.textContent = "";
    const aktuell = strom && strom.getVideoTracks()[0] ? strom.getVideoTracks()[0].getSettings().deviceId : "";
    geraete.forEach((d, i) => {
      const o = document.createElement("option");
      o.value = d.deviceId; o.textContent = d.label || ("Kamera " + (i + 1));
      if (d.deviceId === aktuell) o.selected = true;
      wahl.append(o);
    });
    wahl.disabled = geraete.length < 2;
  }

  $("kameraWahl").addEventListener("change", e => {
    FD.einst.kamera = e.target.value; FD.speichereEinst();
    starteKamera(e.target.value);
  });

  $("zoom").addEventListener("input", e => {
    zoom = parseFloat(e.target.value) || 1;
    buehne.style.setProperty("--zoom", String(zoom));
  });

  // ---------- Foto ----------
  const warte = ms => new Promise(ok => setTimeout(ok, ms));

  async function fotoMachen() {
    setZustand("zaehlt");
    for (let n = 3; n > 0; n--) { $("zaehler").textContent = String(n); await warte(1000); }
    $("zaehler").textContent = "";
    const vb = video.videoWidth, vh = video.videoHeight;
    const seite = Math.min(vb, vh, KREIS * vh / zoom);
    const c = document.createElement("canvas"); c.width = c.height = AUSGABE;
    const g = c.getContext("2d");
    g.translate(AUSGABE, 0); g.scale(-1, 1);              // gespiegelt wie die Vorschau
    g.drawImage(video, (vb - seite) / 2, (vh - seite) / 2, seite, seite, 0, 0, AUSGABE, AUSGABE);
    zeigeFoto(c);
  }

  function zeigeFoto(c) {
    foto = c;
    $("ergebnis").src = c.toDataURL("image/jpeg", 0.9);
    setZustand("foto");
    $("losKnopf").focus({ preventScroll: true });
  }

  function standardKopf() {
    const c = document.createElement("canvas"); c.width = c.height = AUSGABE;
    const g = c.getContext("2d");
    g.fillStyle = "#FFD100"; g.fillRect(0, 0, AUSGABE, AUSGABE);
    g.fillStyle = "#0D2B4E";
    g.beginPath(); g.arc(55, 68, 9, 0, 7); g.arc(105, 68, 9, 0, 7); g.fill();
    g.lineWidth = 8; g.lineCap = "round"; g.strokeStyle = "#0D2B4E";
    g.beginPath(); g.arc(80, 88, 38, 0.25, Math.PI - 0.25); g.stroke();
    return c;
  }

  function losGehts(c) {
    nummer++;
    const name = $("name").value.trim() || ("Spieler " + nummer);
    const s = { kopf: c, url: c.toDataURL("image/jpeg", 0.85), name, best: 0 };
    $("name").value = "";
    stopKamera();
    FD.zeigeSpiel(s);
  }

  $("fotoKnopf").addEventListener("click", fotoMachen);
  $("nochmalKnopf").addEventListener("click", () => { $("ergebnis").hidden = true; foto = null; starteKamera(FD.einst.kamera); });
  $("losKnopf").addEventListener("click", () => { if (foto) losGehts(foto); });
  $("ohneKnopf").addEventListener("click", () => losGehts(standardKopf()));
  $("zurueckKnopf").addEventListener("click", () => { stopKamera(); FD.zeigeSpiel(null); });
  $("dateiKnopf").addEventListener("click", () => $("datei").click());
  $("datei").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const bmp = await createImageBitmap(f);
      const seite = Math.min(bmp.width, bmp.height);
      const c = document.createElement("canvas"); c.width = c.height = AUSGABE;
      c.getContext("2d").drawImage(bmp, (bmp.width - seite) / 2, (bmp.height - seite) / 2, seite, seite, 0, 0, AUSGABE, AUSGABE);
      if (bmp.close) bmp.close();
      stopKamera();
      zeigeFoto(c);
    } catch (err) {
      setZustand("fehler", "Dieses Bild konnte nicht gelesen werden.");
    }
  });

  FD.zeigeKamera = function () {
    FD.spielAus();
    $("spiel").hidden = true;
    sektion.hidden = false;
    $("spielerMarke").hidden = true;
    $("zurueckKnopf").hidden = !FD.aktuellerSpieler();
    foto = null;
    zoom = 1; $("zoom").value = "1"; buehne.style.setProperty("--zoom", "1");
    starteKamera(FD.einst.kamera);
  };

  // Kamera nie im Hintergrund laufen lassen
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && sektion.dataset.zustand === "live") { stopKamera(); setZustand("laedt"); }
    else if (!document.hidden && !sektion.hidden && sektion.dataset.zustand === "laedt" && !strom) starteKamera(FD.einst.kamera);
  });

  // ---------- Offline ----------
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => { $("offline").textContent = "Offline-Betrieb nicht möglich."; });
    navigator.serviceWorker.ready.then(() => { $("offline").textContent = "Bereit für offline."; });
  }

  FD.zeigeKamera();
})();
