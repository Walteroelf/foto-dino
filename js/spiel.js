"use strict";
/* Foto-Dino: das Spiel. Das Foto des Kindes ist der Kopf der Figur. */
window.FotoDino = window.FotoDino || {};
(function () {
  const FD = window.FotoDino;
  const $ = id => document.getElementById(id);

  // ---------- Einstellungen (nur Spielart, keine Fotos) ----------
  const KEY = "foto-dino-einstellungen";
  FD.einst = { tempo: "normal", voegel: true, ton: false, kamera: "" };
  try { Object.assign(FD.einst, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { /* ohne Speicher weiterspielen */ }
  FD.speichereEinst = function () { try { localStorage.setItem(KEY, JSON.stringify(FD.einst)); } catch (e) { /* egal */ } };

  // ---------- Maße ----------
  const W = 900, H = 300, BODEN = 250;
  const KOPF = 48;                     // Durchmesser des Kopfes
  const HOEHE_STEHEN = 78, HOEHE_DUCKEN = 54;
  const SPIELER_X = 90;
  const SCHWERKRAFT = 2400, SPRUNG = 820;
  const TEMPI = {
    langsam: { start: 240, max: 430, zuwachs: 5,  luft: 0.95 },
    normal:  { start: 330, max: 640, zuwachs: 8,  luft: 0.80 },
    schnell: { start: 430, max: 780, zuwachs: 11, luft: 0.74 }
  };

  const cv = $("leinwand"), ctx = cv.getContext("2d");
  const meldung = $("meldung"), meldungText = $("meldungText");
  let farben = {};

  function leseFarben() {
    const s = getComputedStyle(document.documentElement);
    const f = n => s.getPropertyValue(n).trim() || "#0D2B4E";
    farben = { text: f("--text"), hellblau: f("--hellblau"), gruen: f("--gruen"), hellgruen: f("--hellgruen"),
      gelb: f("--gelb"), orange: f("--orange"), silber: f("--silber"), karte: f("--karte") };
  }
  leseFarben();
  if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", leseFarben);

  // ---------- Spielstand ----------
  let zustand = "bereit";   // bereit | lauf | aus
  let aktiv = false;        // Spielbildschirm sichtbar
  let spieler = null;
  let zeit, strecke, tempo, huerden, bisNaechstes, wolken, boden, schritt, letzterFrame, endeZeit, fuenfzig;
  const fig = { y: 0, vy: 0, duck: false };
  let duckHalten = false;

  FD.alle = [];

  function zuruecksetzen() {
    zeit = 0; strecke = 0; huerden = []; bisNaechstes = 500; schritt = 0; fuenfzig = 0;
    fig.y = 0; fig.vy = 0; fig.duck = false;
    tempo = TEMPI[FD.einst.tempo] || TEMPI.normal;
    wolken = [{ x: 150, y: 50, s: 1 }, { x: 480, y: 80, s: 0.8 }, { x: 760, y: 40, s: 1.1 }];
    boden = [];
    for (let i = 0; i < 24; i++) boden.push({ x: Math.random() * W, w: 4 + Math.random() * 14, y: 8 + Math.random() * 30 });
    $("punkte").textContent = "0";
  }

  const geschw = () => Math.min(tempo.max, tempo.start + tempo.zuwachs * zeit);
  const punkte = () => Math.floor(strecke / 30);
  const aufBoden = () => fig.y <= 0 && fig.vy <= 0;

  // ---------- Töne ----------
  let audio = null;
  function ton(freq, dauer, art) {
    if (!FD.einst.ton) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = art || "square"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.08, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dauer);
      o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + dauer);
    } catch (e) { /* ohne Ton weiter */ }
  }

  // ---------- Steuerung ----------
  function springen() {
    if (zustand === "bereit") { starten(); }
    else if (zustand === "aus") { if (performance.now() - endeZeit > 600) starten(); return; }
    if (zustand === "lauf" && aufBoden()) { fig.vy = SPRUNG; ton(520, 0.12); }
  }
  function ducken(an) { duckHalten = an; }

  function starten() {
    zuruecksetzen();
    zustand = "lauf";
    meldung.hidden = true;
    letzterFrame = performance.now();
  }

  document.addEventListener("keydown", e => {
    if (!aktiv || e.repeat && e.code !== "ArrowDown") return;
    const imBedienelement = e.target.closest && e.target.closest("button, select, input, summary, a");
    if (imBedienelement && zustand !== "lauf") return;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { e.preventDefault(); springen(); }
    else if (e.code === "ArrowDown" || e.code === "KeyS") { e.preventDefault(); ducken(true); }
  });
  document.addEventListener("keyup", e => {
    if (e.code === "ArrowDown" || e.code === "KeyS") ducken(false);
  });

  // Tippen auf das Spielfeld: oben springen, unten halten = ducken
  $("feld").addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;
    const r = cv.getBoundingClientRect();
    if (zustand === "lauf" && (e.clientY - r.top) / r.height > 0.66) ducken(true);
    else springen();
  });
  window.addEventListener("pointerup", () => ducken(false));
  window.addEventListener("pointercancel", () => ducken(false));
  window.addEventListener("blur", () => ducken(false));

  $("springKnopf").addEventListener("pointerdown", e => { e.preventDefault(); springen(); });
  $("springKnopf").addEventListener("keydown", e => { if (e.code === "Enter") springen(); });
  $("duckKnopf").addEventListener("pointerdown", e => { e.preventDefault(); ducken(true); });
  $("startKnopf").addEventListener("click", () => { springen(); });
  $("startKnopf").addEventListener("keydown", e => { if (e.code === "Space") e.stopPropagation(); });
  $("neuKnopf").addEventListener("click", () => FD.zeigeKamera());

  // Einstellungen
  $("tempo").value = FD.einst.tempo;
  $("voegel").checked = !!FD.einst.voegel;
  $("ton").checked = !!FD.einst.ton;
  $("tempo").addEventListener("change", e => { FD.einst.tempo = e.target.value; FD.speichereEinst(); });
  $("voegel").addEventListener("change", e => { FD.einst.voegel = e.target.checked; FD.speichereEinst(); });
  $("ton").addEventListener("change", e => { FD.einst.ton = e.target.checked; FD.speichereEinst(); ton(660, 0.1); });

  // ---------- Hindernisse ----------
  function neuesHindernis() {
    const mitVogel = FD.einst.voegel && punkte() >= 80 && Math.random() < 0.3;
    let h;
    if (mitVogel) {
      h = { art: "vogel", x: W + 30, w: 44, boden: 62, h: 28 };
    } else {
      const n = 1 + Math.floor(Math.random() * (punkte() > 150 ? 3 : 2));
      const staemme = [];
      for (let i = 0; i < n; i++) staemme.push(38 + Math.floor(Math.random() * 28));
      h = { art: "kaktus", x: W + 30, w: n * 22 - 4, staemme, h: Math.max.apply(null, staemme), boden: 0 };
    }
    huerden.push(h);
    bisNaechstes = h.w + geschw() * (tempo.luft + Math.random() * 0.8);
  }

  // ---------- Update ----------
  function update(dt) {
    zeit += dt;
    const v = geschw();
    strecke += v * dt;
    schritt += v * dt / 34;

    // Figur
    fig.duck = duckHalten && aufBoden();
    if (!aufBoden() || fig.vy > 0) {
      fig.vy -= SCHWERKRAFT * (duckHalten ? 2.6 : 1) * dt;
      fig.y += fig.vy * dt;
      if (fig.y <= 0) { fig.y = 0; fig.vy = 0; }
    }

    // Hindernisse
    bisNaechstes -= v * dt;
    if (bisNaechstes <= 0) neuesHindernis();
    huerden.forEach(o => { o.x -= v * dt; });
    huerden = huerden.filter(o => o.x + o.w > -20);

    // Wolken und Boden
    wolken.forEach(w => { w.x -= v * dt * 0.15; if (w.x < -80) { w.x = W + 60 + Math.random() * 100; w.y = 25 + Math.random() * 70; } });
    boden.forEach(b => { b.x -= v * dt; if (b.x + b.w < 0) { b.x = W + Math.random() * 40; b.w = 4 + Math.random() * 14; b.y = 8 + Math.random() * 30; } });

    // Punkte
    const p = punkte();
    $("punkte").textContent = String(p);
    if (Math.floor(p / 100) > fuenfzig) { fuenfzig = Math.floor(p / 100); ton(880, 0.15); }

    // Zusammenstoß
    const hoehe = fig.duck ? HOEHE_DUCKEN : HOEHE_STEHEN;
    const a = { x: SPIELER_X + 7, y: BODEN - fig.y - hoehe + 6, w: KOPF - 14, h: hoehe - 8 };
    for (const o of huerden) {
      const b = { x: o.x + 4, y: BODEN - o.boden - o.h + 4, w: o.w - 8, h: o.h - 6 };
      if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) { ende(); return; }
    }
  }

  function ende() {
    zustand = "aus";
    endeZeit = performance.now();
    ton(150, 0.35, "sawtooth");
    const p = punkte();
    if (spieler && p > spieler.best) spieler.best = p;
    $("beste").textContent = String(spieler ? spieler.best : p);
    meldungText.textContent = "Geschafft: " + p + " Punkte";
    $("startKnopf").textContent = "Nochmal";
    meldung.hidden = false;
    FD.zeichneRangliste();
  }

  // ---------- Zeichnen ----------
  function stift(breite) { ctx.lineWidth = breite || 3; ctx.strokeStyle = farben.text; ctx.lineJoin = "round"; ctx.lineCap = "round"; }

  function rundRechteck(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function zeichneWolke(w) {
    ctx.save(); ctx.translate(w.x, w.y); ctx.scale(w.s, w.s);
    ctx.fillStyle = farben.silber; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.arc(18, -8, 18, 0, 7); ctx.arc(40, 0, 14, 0, 7); ctx.rect(0, -2, 40, 14); ctx.fill();
    ctx.restore();
  }

  function zeichneKopf(cx, cy, neigung) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(neigung || 0);
    ctx.beginPath(); ctx.arc(0, 0, KOPF / 2, 0, 7); ctx.closePath();
    ctx.save(); ctx.clip();
    if (spieler && spieler.kopf) ctx.drawImage(spieler.kopf, -KOPF / 2, -KOPF / 2, KOPF, KOPF);
    else { ctx.fillStyle = farben.gelb; ctx.fillRect(-KOPF / 2, -KOPF / 2, KOPF, KOPF); }
    ctx.restore();
    stift(4); ctx.beginPath(); ctx.arc(0, 0, KOPF / 2, 0, 7); ctx.stroke();
    ctx.restore();
  }

  function zeichneFigur(tot) {
    const fx = SPIELER_X + KOPF / 2;          // Mitte
    const fb = BODEN - fig.y;                 // Fußhöhe
    const laeuft = zustand === "lauf" && aufBoden();
    const phase = laeuft ? Math.sin(schritt) : 0;
    stift(6);

    if (fig.duck) {
      // Geduckt: Kopf sitzt fast auf dem Boden, kurze Beine
      ctx.beginPath(); ctx.moveTo(fx - 8, fb - 6); ctx.lineTo(fx - 8 + phase * 6, fb); ctx.moveTo(fx + 8, fb - 6); ctx.lineTo(fx + 8 - phase * 6, fb); ctx.stroke();
      zeichneKopf(fx + 4, fb - 30, 0.12 * phase);
      return;
    }
    // Beine
    const lift = c => Math.max(0, c) * 7;
    const luft = !aufBoden();
    const l1 = luft ? -6 : phase * 8, l2 = luft ? 6 : -phase * 8;
    const f1 = luft ? 0 : lift(Math.cos(schritt)), f2 = luft ? 0 : lift(-Math.cos(schritt));
    ctx.beginPath();
    ctx.moveTo(fx - 6, fb - 16); ctx.lineTo(fx - 6 + l1, fb - f1);
    ctx.moveTo(fx + 6, fb - 16); ctx.lineTo(fx + 6 + l2, fb - f2);
    ctx.stroke();
    // Rumpf
    stift(3); ctx.fillStyle = farben.hellblau; rundRechteck(fx - 13, fb - 34, 26, 20, 7); ctx.fill(); ctx.stroke();
    // Arme
    stift(5); ctx.beginPath();
    const arm = luft ? -12 : -phase * 8;
    ctx.moveTo(fx - 13, fb - 28); ctx.lineTo(fx - 19, fb - 20 + arm * 0.4);
    ctx.moveTo(fx + 13, fb - 28); ctx.lineTo(fx + 19, fb - 20 - arm * 0.4);
    ctx.stroke();
    // Kopf
    zeichneKopf(fx, fb - 54 + (laeuft ? Math.abs(phase) * -2 : 0), tot ? -0.4 : 0.06 * phase);
  }

  function zeichneKaktus(o) {
    const bx = o.x, gb = BODEN;
    o.staemme.forEach((sh, i) => {
      const x = bx + i * 22;
      stift(3); ctx.fillStyle = farben.gruen;
      rundRechteck(x, gb - sh, 18, sh, 8); ctx.fill(); ctx.stroke();
      if (sh >= 46) {
        // Arme
        rundRechteck(x - 8, gb - sh * 0.62, 10, 8, 4); ctx.fill(); ctx.stroke();
        rundRechteck(x - 8, gb - sh * 0.62 - 12, 8, 18, 4); ctx.fill(); ctx.stroke();
        rundRechteck(x + 16, gb - sh * 0.5, 10, 8, 4); ctx.fill(); ctx.stroke();
        rundRechteck(x + 18, gb - sh * 0.5 - 12, 8, 18, 4); ctx.fill(); ctx.stroke();
      }
    });
  }

  function zeichneVogel(o) {
    const cx = o.x + o.w / 2, cy = BODEN - o.boden - o.h / 2;
    const flug = Math.sin(zeit * 14);
    stift(3);
    // Flügel
    ctx.fillStyle = farben.gelb;
    ctx.beginPath(); ctx.moveTo(cx - 6, cy - 2); ctx.lineTo(cx + 8, cy - 2); ctx.lineTo(cx + 2, cy - 4 - flug * 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Körper
    ctx.fillStyle = farben.orange;
    ctx.beginPath(); ctx.ellipse(cx, cy, 20, 11, 0, 0, 7); ctx.fill(); ctx.stroke();
    // Schnabel und Auge
    ctx.fillStyle = farben.gelb;
    ctx.beginPath(); ctx.moveTo(cx - 19, cy - 3); ctx.lineTo(cx - 30, cy + 1); ctx.lineTo(cx - 19, cy + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = farben.text; ctx.beginPath(); ctx.arc(cx - 11, cy - 3, 2.5, 0, 7); ctx.fill();
  }

  function zeichne() {
    ctx.clearRect(0, 0, W, H);
    wolken.forEach(zeichneWolke);
    // Boden
    stift(3); ctx.beginPath(); ctx.moveTo(0, BODEN + 2); ctx.lineTo(W, BODEN + 2); ctx.stroke();
    ctx.fillStyle = farben.silber;
    boden.forEach(b => ctx.fillRect(b.x, BODEN + 8 + b.y * 0.9, b.w, 3));
    huerden.forEach(o => (o.art === "vogel" ? zeichneVogel(o) : zeichneKaktus(o)));
    zeichneFigur(zustand === "aus");
  }

  // ---------- Schleife ----------
  function schleife(jetzt) {
    requestAnimationFrame(schleife);
    if (!aktiv) return;
    if (zustand === "lauf") {
      const dt = Math.min(0.05, (jetzt - letzterFrame) / 1000);
      letzterFrame = jetzt;
      if (dt > 0) update(dt);
    }
    zeichne();
  }

  function groesse() {
    const r = cv.getBoundingClientRect();
    if (!r.width) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.width * dpr * H / W);
    ctx.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0);
  }
  if (window.ResizeObserver) new ResizeObserver(groesse).observe(cv); else window.addEventListener("resize", groesse);

  document.addEventListener("visibilitychange", () => { letzterFrame = performance.now(); if (document.hidden && zustand === "lauf") { ducken(false); } });

  // ---------- Rangliste ----------
  FD.zeichneRangliste = function () {
    const liste = $("rangliste");
    liste.textContent = "";
    const sortiert = FD.alle.filter(s => s.best > 0).sort((a, b) => b.best - a.best).slice(0, 8);
    $("rangLeer").hidden = sortiert.length > 0;
    sortiert.forEach(s => {
      const li = document.createElement("li");
      if (s === spieler) li.className = "aktuell";
      const img = document.createElement("img");
      img.src = s.url; img.alt = "";
      const n = document.createElement("span"); n.className = "rname"; n.textContent = s.name;
      const p = document.createElement("output"); p.textContent = String(s.best);
      li.append(img, n, p);
      liste.append(li);
    });
  };

  // ---------- Anbindung an die Kamera-Seite ----------
  FD.zeigeSpiel = function (neuerSpieler) {
    if (neuerSpieler) {
      spieler = neuerSpieler;
      if (FD.alle.indexOf(spieler) < 0) FD.alle.push(spieler);
    }
    $("kamera").hidden = true;
    $("spiel").hidden = false;
    aktiv = true;
    $("beste").textContent = String(spieler ? spieler.best : 0);
    const marke = $("spielerMarke");
    marke.textContent = spieler ? spieler.name : "";
    marke.hidden = !spieler;
    zuruecksetzen();
    zustand = "bereit";
    meldungText.textContent = "Leertaste oder Tippen: Los!";
    $("startKnopf").textContent = "Start";
    meldung.hidden = false;
    FD.zeichneRangliste();
    groesse();
    letzterFrame = performance.now();
    $("startKnopf").focus({ preventScroll: true });
  };
  FD.spielAus = function () { aktiv = false; zustand = "bereit"; };
  FD.aktuellerSpieler = () => spieler;

  zuruecksetzen();
  requestAnimationFrame(schleife);
})();
