# Foto-Dino (Arbeitstitel)

Endlos-Läufer wie der Dino im Chrome-Browser, wenn das Internet fehlt. Statt des Dinos läuft ein Kind: Das Foto kommt von der Webcam der Tafel (oder aus einer Bilddatei) und ist der Kopf der Figur.

- **Kamera:** Auswahl der Kamera, wenn die Tafel mehrere hat. Kreis zum Hineinstellen, Zoom „Näher ran“, 3-Sekunden-Countdown, dann „Los geht’s“ oder „Nochmal“.
- **Ohne Kamera:** „Bild aus Datei“ oder „Ohne Foto spielen“ (gelbes Gesicht).
- **Steuerung:** Leertaste oder Pfeil hoch = springen, Pfeil runter = ducken. Am Bildschirm: großer Knopf „Springen“ und „Ducken“, oder oben aufs Spielfeld tippen (springen) bzw. unten halten (ducken). Ein Taster am Kabel-Adapter (meldet sich als Leertaste) reicht zum Spielen.
- **Einstellungen:** Tempo (langsam, normal, schnell), Vögel an/aus (Vögel gehen auch durch Springen), Töne.
- **Rangliste:** Jedes Kind hat seinen Besten mit Foto. Gilt nur, solange die Seite offen ist.
- **Datenschutz:** Fotos und Namen liegen nur im Arbeitsspeicher der Seite. Nichts wird gesendet oder gespeichert. Gemerkt werden nur Tempo, Vögel, Töne und die gewählte Kamera.
- **Kamera braucht `https://` oder `localhost`.** Läuft nach dem ersten Öffnen offline (Service Worker, bei Änderungen Version in `sw.js` erhöhen).
- Lokal testen: `python3 -m http.server 8766`, dann `http://localhost:8766`.

Gestaltung: `DESIGN.md`. © 2026 Walteroelf · Work in Progress · [CC BY-NC-SA 4.0](LICENSE.md)
