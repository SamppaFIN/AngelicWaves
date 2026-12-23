# AngelicVoices

Hum, sing, whistle or play a note, and see how close it is to one of five tones: 432, 528, 639, 741 or 963 Hz.

Live at <https://samppafin.github.io/AngelicWaves/>. It runs entirely in the browser. No sound is recorded or sent anywhere, unless you turn on the mood trial described below.

## What it does

- **Listen**: measures the pitch from the microphone and shows it on a dial. Hold a tone and the ring fills. For speech it draws the pitch over time and gives the typical pitch and the usual range. There is a demo for devices without a microphone. Buttons play pitches used in churches, from today's organ A to the bells of Cologne and Notre-Dame.
- **Mood of speech** (trial, off by default): judges from the words whether each phrase is positive, neutral or negative. The browser turns speech into text and may send the sound to its maker to do so. The mood is judged on the device with a model that is downloaded once (about 70 MB). The text is not saved.
- **Tones**: plays each tone, all five together, or any frequency from 100 to 1200 Hz.
- **Journal**: keeps your sessions and notes in this browser. A session can be shared as a link; the data is in the link itself, so no server is needed.
- **Background**: where the tones come from, and what is and isn't known about them.

It works offline after the first visit and can be installed on a phone's home screen.

The meanings of the tones come from the sound-healing tradition. They are beliefs, not medical facts.

## Development

Needs Node 22 or 24.

```bash
npm install
npm run dev      # development server
npm test         # unit tests
npm run check    # type check
npm run build    # production build in dist/
```

Browsers allow the microphone only over https or on localhost.

| Path | Contents |
| --- | --- |
| `src/audio/pitch.ts` | Pitch detection (YIN) and the spectrum for the dial's rays |
| `src/audio/tones.ts` | The five tones, and matching a pitch to them |
| `src/audio/holds.ts` | How long each tone has been held |
| `src/audio/track.ts` | Pitch over time, typical pitch and range |
| `src/audio/listener.ts` | Microphone and demo signal |
| `src/audio/church.ts` | The church sounds: pitches and bell partials |
| `src/audio/player.ts` | Tone playback |
| `src/mood/` | Speech to text, and judging the mood in a worker |
| `public/mood/` | The mood model, its word list and its licence |
| `src/lib/text.ts` | All texts in English and Finnish |
| `src/lib/` | Sessions, share links, storage, offline use |
| `src/views/`, `src/components/` | The interface |

### How a tone is recognised

The app looks for the length of one vibration in the sound wave instead of the loudest frequency in a spectrum. This makes it accurate to a fraction of a hertz for a steady note, so 432 and 440 Hz are not mixed up. Speech glides quickly, so only the newest 43 ms are searched for a pitch, and the longer slice is used to sharpen it. A tone counts when the pitch stays within 5 Hz of it for half a second. The limit can be changed to 2 or 7 Hz.

By default other octaves count too: 216 Hz is the same note as 432 Hz, one octave lower. The app always shows the frequency it actually heard. This can be turned off in the settings.

### How the mood is judged

The model is [multilingual-sentiment-small](https://huggingface.co/Horizon-Labs/multilingual-sentiment-small) (Apache 2.0), made smaller for the browser: only the word pieces used in Finnish and English were kept, and the numbers were stored in 8 bits. `tools/shrink-mood-model.py` does this. On the first 500 Finnish sentences of the test set of [mteb/multilingual-sentiment-classification](https://huggingface.co/datasets/mteb/multilingual-sentiment-classification) it tells positive from negative in 83.8 %, the original in 85.0 %. If you change the files in `public/mood/`, also change the number in `MOOD_CACHE` in `src/mood/mood.worker.ts`, or people keep the old ones.

## Deployment

**GitHub Pages**: every push to `main` is tested, built and published by `.github/workflows/deploy.yml`. In the repository settings, Pages → Source must be set to **GitHub Actions**. If it is set to a branch, Pages serves the source code and the site is blank.

**Heroku**: see [docs/HEROKU_DEPLOY_RULES.md](docs/HEROKU_DEPLOY_RULES.md).

The build uses relative paths, so `dist/` works at any address without settings.

## Credits

Copyright © 2025 Aurora (AI) & Infinite (Co-Author). MIT License.

The mood model in `public/mood/` is under the Apache License 2.0; see the notice there.
