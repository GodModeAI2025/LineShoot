# LineShoot — Hellwave

[**Jetzt im Browser spielen**](https://godmodeai2025.github.io/LineShoot/)

Überlebe drei Wellen am Ocean Drive. Weiche den Feuerbällen aus und besiege Inferno. Der pinke Pfeil zeigt zum nächsten Gegner außerhalb deines Blickfelds. Nach jeder überstandenen Welle bekommst du bis zu 25 Lebenspunkte zurück.

[![Die erste Welle am Ocean Drive](gameplay.png)](https://godmodeai2025.github.io/LineShoot/)

## Steuerung

| Aktion | Tastatur und Maus |
| --- | --- |
| Bewegen | W A S D |
| Zielen | Maus oder Pfeiltasten, mit linker Umschalttaste langsamer |
| Feuern | Linke Maustaste oder E halten |
| Dash | Leertaste |
| Pause | Esc oder P |
| Ton und Vollbild | M und F |

Auf dem Touchscreen bewegst du dich durch Ziehen auf der linken Seite. Rechts halten und ziehen zum Feuern und Zielen. Die Taste » löst den Dash aus.

## Lokal spielen

Du brauchst Node.js ab Version 18 und einen Browser mit WebGL. Auf dem Mac kannst du **Hellwave starten.command** doppelklicken. Alternativ startest du im Projektordner mit `npm start` und öffnest [127.0.0.1:4177](http://127.0.0.1:4177/). Mit Strg+C beendest du den Server.

Alle Spieldateien und Three.js sind enthalten. Das Spiel funktioniert offline. Die Tests laufen mit `npm test`.

## Technik

Der lokale Node.js-Server und GitHub Pages liefern denselben Ordner [docs](docs/) aus. Das Spiel läuft im Browser mit WebGL und Web Audio. Die Illustrationen wurden für Hellwave mit OpenAI Imagegen erstellt.

[Projektlizenz](LICENSE) · [Three.js 0.160.1, MIT](docs/THREE-LICENSE.txt)
