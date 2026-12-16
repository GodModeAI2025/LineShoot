# LineShoot — Hellwave

[**Jetzt im Browser spielen**](https://godmodeai2025.github.io/LineShoot/)

Starte mit **Linksklick oder Leertaste**. Halte die Taste für Dauerfeuer gedrückt. Das Fadenkreuz wird türkis, wenn du ein Ziel erfasst. Zum Ausweichen drückst du **Umschalt** zusammen mit einer Richtung.

[![Die erste Begegnung am Ocean Drive](gameplay.png)](https://godmodeai2025.github.io/LineShoot/)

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

## Lokal spielen

Du brauchst Node.js ab Version 18 und einen Browser mit WebGL. Auf dem Mac kannst du **Hellwave starten.command** doppelklicken. Alternativ startest du im Projektordner mit `npm start` und öffnest [127.0.0.1:4177](http://127.0.0.1:4177/). Mit Strg+C beendest du den Server.

Alle Spieldateien und Three.js sind enthalten. Das Spiel funktioniert offline. Die Tests laufen mit `npm test`.

## Technik

Der lokale Node.js-Server und GitHub Pages liefern denselben Ordner [docs](docs/) aus. Das Spiel läuft im Browser mit WebGL und Web Audio. Die Illustrationen wurden für Hellwave mit OpenAI Imagegen erstellt.

[Projektlizenz](LICENSE) · [Three.js 0.160.1, MIT](docs/THREE-LICENSE.txt)
