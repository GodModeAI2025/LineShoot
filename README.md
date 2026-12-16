# LineShoot — Hellwave

[**Jetzt im Browser spielen**](https://godmodeai2025.github.io/LineShoot/)

Starte mit **Linksklick oder Leertaste**. Halte die Taste für Dauerfeuer gedrückt. Das Fadenkreuz wird türkis, wenn du ein Ziel erfasst. Zum Ausweichen drückst du **Umschalt** zusammen mit einer Richtung.

[![Die erste Begegnung am Ocean Drive](gameplay.png)](https://godmodeai2025.github.io/LineShoot/)

## 1 gegen 1 im WLAN

Öffnet auf beiden Geräten [das Spiel](https://godmodeai2025.github.io/LineShoot/) oder dieselbe Version der Offline-Datei `LineShoot.html`. Verbindet euch mit demselben WLAN und wählt **1 gegen 1**.

1. **Spieler 1** wählt **Duell erstellen** und gibt den Einladungscode weiter.
2. **Spieler 2** wählt **Code eingeben**, fügt die Einladung ein und klickt auf **Antwort erzeugen**. Den Antwortcode gibt er an Spieler 1 zurück.
3. **Spieler 1** fügt die Antwort ein und klickt auf **Verbinden**. Sobald beide **Bereit** gewählt haben, startet der Countdown.

Die Codes enthalten die Verbindungsdaten für genau dieses Duell. Teilt sie nur miteinander und lasst beide Fenster offen. Ihr könnt die Codes kopieren oder mit **Als Datei sichern** und **Datei öffnen** austauschen, etwa per AirDrop oder USB-Stick.

Wer zuerst drei Runden am Ocean Drive gewinnt, siegt. **P** pausiert für beide. Zum Weiterspielen oder für eine Revanche müssen beide zustimmen.

Das Spiel verwendet einen direkten WebRTC-Datenkanal ohne Spielserver, Vermittlungsdienst, STUN oder TURN. Der einladende Browser wertet die Treffer aus. Erlaubt dem Browser den Zugriff auf das lokale Netzwerk, falls er danach fragt. Bei Verbindungsproblemen prüft, ob das WLAN direkte Verbindungen zwischen Geräten erlaubt. Erstellt danach eine neue Einladung.

## Kampagne

1. **Ocean Drive** · Besiege die sechs Gegner und laufe durch das leuchtende Portal.
2. **Neon Docks** · Sammle die drei türkisfarbenen Energiekerne zwischen den Containern ein. Das Radar zeigt ihre Position. Gehe anschließend zum Portal.
3. **Solar Temple** · Verlasse die Feuerkreise und besiege Inferno. Sobald der Schild erscheint, erledige zuerst die beiden Wächter.

Weiße Punkte auf dem Radar zeigen Heilung an. Nach einer Niederlage kannst du das aktuelle Level wiederholen. Die höchste freigeschaltete Levelnummer bleibt im Browser gespeichert. Im Hauptmenü kannst du abgeschlossene Abschnitte erneut starten.

## Steuerung

| Aktion | Tastatur und Maus |
| --- | --- |
| Bewegen | W A S D |
| Zielen | Maus oder Pfeiltasten, mit Q langsamer |
| Feuern | Linksklick, Leertaste oder E halten |
| Dash | Umschalt |
| Pause und Einstellungen | Esc oder P |
| Ton und Vollbild | M und F |

**Am Mac** kannst du in der Pause unter „Steuerung“ den Modus „Trackpad · freies Zielen“ wählen. Klicke dann direkt auf Gegner. Am Fensterrand dreht sich die Ansicht. Dieser Modus greift auch, wenn der Browser die Maus nicht einfangen kann.

Auf dem Touchscreen bewegst du dich durch Ziehen auf der linken Seite. Rechts halten und ziehen zum Feuern und Zielen. Die Taste » löst den Dash aus.

## Offline spielen

Öffne die fertige Datei **LineShoot.html** direkt in einem aktuellen Browser mit WebGL. Sie enthält alle Spieldateien und Grafiken. Beide Geräte können damit ohne Internet und ohne Node.js spielen.

Um die Datei aus dem Quellcode zu erstellen, führe mit Node.js ab Version 18 im Projektordner `npm run offline` aus. Die Tests laufen mit `npm test`. Es müssen keine Pakete installiert werden.

Für die lokale Entwicklung startet `npm start` die Website unter [127.0.0.1:4177](http://127.0.0.1:4177/). Auf dem Mac kannst du auch **Hellwave starten.command** doppelklicken. Mit Strg+C beendest du den lokalen Server.

## Technik

Der lokale Node.js-Server und GitHub Pages liefern denselben Ordner [docs](docs/) aus. Das Spiel läuft im Browser mit WebGL und Web Audio. Die Illustrationen wurden für Hellwave mit OpenAI Imagegen erstellt.

[Projektlizenz](LICENSE) · [Three.js 0.160.1, MIT](docs/THREE-LICENSE.txt)
