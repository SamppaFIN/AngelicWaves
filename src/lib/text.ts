import { createContext, useContext, useMemo } from "react";
import type { ListenError } from "../audio/listener";
import type { Mood } from "../mood/mood.worker";
import type { RecogniserError } from "../mood/recogniser";
import { formatDate, formatDuration } from "./session";

export type Language = "en" | "fi";

type Pair = [title: string, text: string];

interface Messages {
  /** Offered while the other language is in use. */
  switchTo: string;
  pages: [listen: string, tones: string, journal: string, background: string];
  pagesLabel: string;
  noteNames: string[];
  cents: (n: number) => string;
  tones: Record<number, [name: string, tradition: string]>;
  church: Record<string, [name: string, detail: string]>;

  dial: string;
  playTone: (hz: number, name: string) => string;
  lastHeard: string;
  /** "one octave below" */
  octave: (n: number) => string;
  /** "528 Hz, one octave below at 264 Hz" */
  toneAt: (tone: number, octave: number, target: string) => string;
  ready: Pair;
  held: (duration: string) => string;
  hit: string;
  slide: (up: boolean, hz: string) => string;
  nearest: (tone: string) => string;
  was: (tone: string) => string;
  tryOctaves: string;
  typical: (hz: string) => string;
  usual: (low: string, high: string) => string;
  holdOne: string;
  silent: Pair;
  unclear: Pair;
  listening: Pair;
  demoStarting: string;
  demoNote: string;
  errors: Record<ListenError, Pair>;
  start: string;
  again: string;
  retry: string;
  watchDemo: string;
  cancel: string;
  endDemo: string;
  stop: string;
  playingMeanwhile: string;
  demo: string;
  session: string;
  about: string;
  privacy: string;
  announce: (tone: number) => string;

  curve: string;
  curveHelp: string;
  curveLabel: (seconds: string, typical: string, low: string, high: string) => string;
  secondsAgo: (n: number) => string;
  now: string;
  typicalKey: string;
  usualKey: string;

  heldTones: (n: number) => string;
  saved: string;
  openJournal: string;
  note: string;
  notePlaceholder: string;
  cantSave: string;
  save: string;
  discard: string;

  moodTitle: string;
  trial: string;
  moodIntro: string;
  moodService: string;
  moodDownload: string;
  moodPermission: string;
  moodOn: string;
  moodOff: string;
  moodIsOn: string;
  moodUnsupported: string;
  moodLoading: (percent: number) => string;
  moodFailed: string;
  moodRetry: string;
  moodErrors: Record<RecogniserError, string>;
  moodWaiting: string;
  moodNoWords: string;
  moodSent: string;
  moodNotKept: string;
  moods: Record<Mood, string>;
  mostly: Record<Mood | "mixed", string>;

  churchTitle: string;
  approx: string;
  churchNote: string;
  churchSources: string;

  settings: string;
  tolerance: string;
  sensitivity: string;
  low: string;
  medium: string;
  high: string;
  octaves: string;
  octavesHelp: string;

  heardAt: (hz: string, longest: string) => string;

  tonesTitle: string;
  tonesIntro: string;
  play: string;
  volume: string;
  playAll: string;
  stopAll: string;
  anyFrequency: string;
  playHz: (hz: number) => string;
  playing: (what: string) => string;
  allFive: string;

  journalIntro: string;
  journalEmpty: string;
  goListen: string;
  deleted: string;
  undo: string;
  remove: string;
  listenedFor: (duration: string) => string;

  share: string;
  copied: string;
  shareTitle: string;
  shareLink: string;
  sharedTitle: string;
  sharedText: string;
  sharedPage: string;
  brokenTitle: string;
  brokenText: string;
  tryIt: string;
}

const en: Messages = {
  switchTo: "In English",
  pages: ["Listen", "Tones", "Journal", "Background"],
  pagesLabel: "Pages",
  noteNames: ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"],
  cents: (n) => (n === 1 ? "1 cent" : `${n} cents`),
  tones: {
    432: ["Grounding", "Called the Earth's tone. Used to settle down and feel steady."],
    528: ["Transformation", "Called the miracle tone. Tied to change, love and fresh starts."],
    639: ["Connection", "Used for relationships, understanding and harmony between people."],
    741: ["Intuition", "Used for clear thinking, self-expression and solving problems."],
    963: ["Spirit", "Called the tone of the divine. Used for prayer and meditation."],
  },
  church: {
    "organ-440": ["Organ today", "The modern A"],
    "organ-415": ["Baroque pitch", "Bach's church music as played now"],
    "organ-465": ["Bach's organs", "The old, higher choir pitch"],
    "organ-390": ["Versailles chapel", "Organ tuning fork, 1795"],
    "bell-cologne": ["Cologne Cathedral", "St. Peter's Bell, a low\u00a0C"],
    "bell-notre-dame": ["Notre-Dame, Paris", "The Emmanuel bell, a low\u00a0F♯"],
  },

  dial: "Pitch dial",
  playTone: (hz, name) => `Play ${hz} Hz, ${name}`,
  lastHeard: "Last heard",
  octave: (n) => `${Math.abs(n) === 1 ? "one octave" : `${Math.abs(n)} octaves`} ${n < 0 ? "below" : "above"}`,
  toneAt: (tone, octave, target) => (octave ? `${tone} Hz, ${en.octave(octave)} at ${target} Hz` : `${tone} Hz`),
  ready: ["Find the five tones", "Hum, sing, whistle, play a note or just talk, and the halo shows where your sound is."],
  held: (duration) => `Held for ${duration}. Keep going.`,
  hit: "That's it. Hold it there.",
  slide: (up, hz) => `Slide ${up ? "up" : "down"} ${hz} Hz`,
  nearest: (tone) => `The nearest tone is ${tone}.`,
  was: (tone) => `That was ${tone}.`,
  tryOctaves: "You can also count other octaves in the settings.",
  typical: (hz) => `Typically ${hz} Hz`,
  usual: (low, high) => `Your voice stays mostly between ${low} and ${high} Hz.`,
  holdOne: "Hold one note to see which tone is nearest.",
  silent: ["Very little sound is coming in", "Move closer to the microphone, or set its sensitivity to high below."],
  unclear: ["No clear note yet", "There is sound, but no steady pitch. Try one long hum or whistle."],
  listening: ["Listening", "Hum, sing, whistle, play a note or just talk."],
  demoStarting: "Starting the demo",
  demoNote: "This is a made-up signal, not your microphone.",
  errors: {
    denied: [
      "The microphone is blocked",
      "Allow it for this site: tap the icon beside the web address, set Microphone to Allow, then try again.",
    ],
    missing: ["No microphone found", "Connect one, or check that it is switched on in your system settings, then try again."],
    busy: ["Another app is using the microphone", "Close calls or recorders that may be using it, then try again."],
    unsupported: [
      "This browser can't use the microphone here",
      "Open the page over https in a current version of Chrome, Edge, Firefox or Safari.",
    ],
    lost: ["The microphone was disconnected", "Listening has stopped. Connect it again and start over."],
    failed: ["The microphone didn't start", "Reload the page and try again. If it still fails, try another browser."],
  },
  start: "Start listening",
  again: "Listen again",
  retry: "Try again",
  watchDemo: "Watch a demo",
  cancel: "Cancel",
  endDemo: "End demo",
  stop: "Stop",
  playingMeanwhile: "A tone is playing. Use headphones, or the microphone will hear it too.",
  demo: "Demo",
  session: "This session",
  about: "Tap a number on the halo to hear that tone.",
  privacy: "Sound is measured on this device: nothing is recorded or sent anywhere.",
  announce: (tone) => `${tone} hertz`,

  curve: "Your voice",
  curveHelp: "Touch the curve to read a moment.",
  curveLabel: (seconds, typical, low, high) =>
    `Pitch over ${seconds}. Typically ${typical} Hz, mostly between ${low} and ${high} Hz. Use the arrow keys to read single moments.`,
  secondsAgo: (n) => `${n} s ago`,
  now: "now",
  typicalKey: "Typical",
  usualKey: "Mostly between",

  heldTones: (n) => `You held ${n === 1 ? "one tone" : `${n} tones`}`,
  saved: "Saved.",
  openJournal: "Open the journal",
  note: "Note",
  notePlaceholder: "Singing bowl, evening, kitchen",
  cantSave: "This browser isn't letting the page store anything, so the session can't be saved. You can still share it as a link.",
  save: "Save to journal",
  discard: "Discard",

  moodTitle: "Mood of speech",
  trial: "trial",
  moodIntro: "Judges from the words whether the talk is positive, neutral or negative. It can be wrong, and it misses sarcasm.",
  moodService: "Your browser turns the speech into text, and may send the sound to its maker (Google or Apple, for example).",
  moodDownload: "The mood is judged on this device. That needs a one-time download of about 70 MB, so use Wi-Fi.",
  moodPermission: "Ask the others before you listen to them.",
  moodOn: "Turn on and download",
  moodOff: "Turn off and free the space",
  moodIsOn: "On. Start listening and talk.",
  moodUnsupported: "This browser can't turn speech into text. Try Chrome, Edge or Safari.",
  moodLoading: (percent) => `Getting the mood model ready: ${percent} %`,
  moodFailed: "The mood model didn't load. Check the connection and the free space on the device.",
  moodRetry: "Try again",
  moodErrors: {
    blocked: "The browser doesn't allow speech recognition on this page. Check the microphone permission.",
    microphone: "Speech recognition can't use the microphone in this browser. The pitch is still measured.",
    language: "This browser can't recognise English.",
    network: "Speech recognition has no connection. The pitch is still measured.",
    failed: "Speech recognition stopped working. The pitch is still measured.",
  },
  moodWaiting: "Waiting for words.",
  moodNoWords: "Your voice is heard, but no words are coming through. The phone may be giving the microphone only to the pitch meter.",
  moodSent: "The pitch is measured on this device. The browser may send the speech to its maker's service to turn it into text.",
  moodNotKept: "The text is not saved.",
  moods: { positive: "Positive", neutral: "Neutral", negative: "Negative" },
  mostly: { positive: "Mostly positive", neutral: "Mostly neutral", negative: "Mostly negative", mixed: "Both positive and negative" },

  churchTitle: "Sounds of the church",
  approx: "about",
  churchNote: "Made by the app, not recordings.",
  churchSources: "Where the numbers come from",

  settings: "Settings",
  tolerance: "How close counts",
  sensitivity: "Microphone sensitivity",
  low: "Low",
  medium: "Medium",
  high: "High",
  octaves: "Count other octaves",
  octavesHelp: "A low voice can hum 216 Hz for 432 Hz: the same note, one octave below.",

  heardAt: (hz, longest) => `Heard at ${hz} Hz, longest hold ${longest}`,

  tonesTitle: "Hear the tones",
  tonesIntro:
    "Play one to learn its pitch, then find it with your voice. Start with the volume low: steady tones sound louder than music.",
  play: "Play",
  volume: "Volume",
  playAll: "Play all five together",
  stopAll: "Stop all five",
  anyFrequency: "Any frequency:",
  playHz: (hz) => `Play ${hz} Hz`,
  playing: (what) => `Playing ${what}`,
  allFive: "all five tones",

  journalIntro: "Your saved sessions. They stay in this browser until you delete them or clear its data.",
  journalEmpty: "Nothing saved yet. Listen for a moment, then stop and save the session.",
  goListen: "Go and listen",
  deleted: "Session deleted.",
  undo: "Undo",
  remove: "Delete",
  listenedFor: (duration) => `Listened for ${duration}`,

  share: "Share",
  copied: "Link copied",
  shareTitle: "AngelicVoices session",
  shareLink: "Link to this session",
  sharedTitle: "A shared session",
  sharedText: "Someone listened to their voice and sent you the result.",
  sharedPage: "Shared session",
  brokenTitle: "This link is incomplete",
  brokenText: "The session is stored in the link itself, and part of it is missing. Ask for the link again, and copy all of it.",
  tryIt: "Try it yourself",
};

const fi: Messages = {
  switchTo: "Suomeksi",
  pages: ["Kuuntele", "Sävelet", "Päiväkirja", "Taustaa"],
  pagesLabel: "Sivut",
  noteNames: ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B", "H"],
  cents: (n) => (n === 1 ? "1 sentti" : `${n} senttiä`),
  tones: {
    432: ["Maadoitus", "Kutsutaan maan säveleksi. Käytetään rauhoittumiseen ja tasapainoon."],
    528: ["Muutos", "Kutsutaan ihmesäveleksi. Liitetään muutokseen, rakkauteen ja uuteen alkuun."],
    639: ["Yhteys", "Käytetään ihmissuhteisiin, ymmärrykseen ja sopusointuun."],
    741: ["Intuitio", "Käytetään ajatusten selkeyteen, itseilmaisuun ja ongelmien ratkaisuun."],
    963: ["Henki", "Kutsutaan jumalalliseksi säveleksi. Käytetään rukoukseen ja mietiskelyyn."],
  },
  church: {
    "organ-440": ["Urut nyt", "Nykyinen A"],
    "organ-415": ["Barokkiviritys", "Bachin kirkkomusiikki nykyään soitettuna"],
    "organ-465": ["Bachin urut", "Vanha, korkeampi kuoroviritys"],
    "organ-390": ["Versailles'n kappeli", "Urkujen äänirauta, 1795"],
    "bell-cologne": ["Kölnin tuomiokirkko", "Pietarinkello, matala\u00a0C"],
    "bell-notre-dame": ["Notre-Dame, Pariisi", "Emmanuel-kello, matala\u00a0F♯"],
  },

  dial: "Sävelmittari",
  playTone: (hz, name) => `Soita ${hz} Hz, ${name}`,
  lastHeard: "Viimeksi kuultu",
  octave: (n) => `${Math.abs(n) === 1 ? "oktaavia" : `${Math.abs(n)} oktaavia`} ${n < 0 ? "alempana" : "ylempänä"}`,
  toneAt: (tone, octave, target) => (octave ? `${tone} Hz, ${fi.octave(octave)} eli ${target} Hz` : `${tone} Hz`),
  ready: ["Löydä viisi säveltä", "Hyräile, laula, vihellä, soita tai vain puhu. Kehä näyttää, missä kohdassa äänesi on."],
  held: (duration) => `Pidetty ${duration}. Jatka vain.`,
  hit: "Juuri noin. Pidä ääni siinä.",
  slide: (up, hz) => `${up ? "Nosta" : "Laske"} ${hz} Hz`,
  nearest: (tone) => `Lähin sävel on ${tone}.`,
  was: (tone) => `Se oli ${tone}.`,
  tryOctaves: "Voit laskea mukaan myös muut oktaavit asetuksista.",
  typical: (hz) => `Tyypillisesti ${hz} Hz`,
  usual: (low, high) => `Äänesi on enimmäkseen välillä ${low}–${high} Hz.`,
  holdOne: "Pidä yhtä ääntä, niin näet lähimmän sävelen.",
  silent: ["Ääntä kuuluu hyvin vähän", "Siirry lähemmäs mikrofonia tai valitse alta asetuksista suuri herkkyys."],
  unclear: ["Selvää säveltä ei vielä kuulu", "Ääntä tulee, mutta sen korkeus ei pysy paikallaan. Kokeile yhtä pitkää hyräilyä tai vihellystä."],
  listening: ["Kuuntelen", "Hyräile, laula, vihellä, soita tai vain puhu."],
  demoStarting: "Esittely alkaa",
  demoNote: "Tämä on keinotekoinen ääni, ei oma mikrofonisi.",
  errors: {
    denied: [
      "Mikrofonin käyttö on estetty",
      "Salli se tälle sivulle: napauta osoitteen vieressä olevaa kuvaketta, salli mikrofoni ja yritä uudelleen.",
    ],
    missing: ["Mikrofonia ei löytynyt", "Liitä mikrofoni tai tarkista laitteen asetuksista, että se on päällä. Yritä sitten uudelleen."],
    busy: ["Toinen sovellus käyttää mikrofonia", "Sulje puhelut ja nauhurit, jotka voivat käyttää sitä, ja yritä uudelleen."],
    unsupported: [
      "Tämä selain ei voi käyttää mikrofonia täällä",
      "Avaa sivu https-osoitteesta Chromen, Edgen, Firefoxin tai Safarin uudella versiolla.",
    ],
    lost: ["Yhteys mikrofoniin katkesi", "Kuuntelu päättyi. Liitä mikrofoni uudelleen ja aloita alusta."],
    failed: ["Mikrofoni ei käynnistynyt", "Lataa sivu uudelleen ja yritä taas. Jos se ei auta, kokeile toista selainta."],
  },
  start: "Aloita kuuntelu",
  again: "Kuuntele uudelleen",
  retry: "Yritä uudelleen",
  watchDemo: "Katso esittely",
  cancel: "Peruuta",
  endDemo: "Lopeta esittely",
  stop: "Lopeta",
  playingMeanwhile: "Sävel soi. Käytä kuulokkeita, muuten mikrofoni kuulee senkin.",
  demo: "Esittely",
  session: "Tämä istunto",
  about: "Napauta kehän numeroa, niin kuulet sen sävelen.",
  privacy: "Ääni mitataan tällä laitteella: mitään ei nauhoiteta eikä lähetetä.",
  announce: (tone) => `${tone} hertsiä`,

  curve: "Äänesi",
  curveHelp: "Kosketa käyrää, niin näet yksittäisen hetken.",
  curveLabel: (seconds, typical, low, high) =>
    `Äänen korkeus, kesto ${seconds}. Tyypillisesti ${typical} Hz, enimmäkseen ${low}–${high} Hz. Nuolinäppäimillä näet yksittäiset hetket.`,
  secondsAgo: (n) => `${n} s sitten`,
  now: "nyt",
  typicalKey: "Tyypillinen",
  usualKey: "Enimmäkseen",

  heldTones: (n) => (n === 1 ? "Pidit yhtä säveltä" : `Pidit ${n} säveltä`),
  saved: "Tallennettu.",
  openJournal: "Avaa päiväkirja",
  note: "Muistiinpano",
  notePlaceholder: "Äänimalja, ilta, keittiö",
  cantSave: "Selain ei anna sivun tallentaa mitään, joten istuntoa ei voi tallentaa. Voit silti jakaa sen linkkinä.",
  save: "Tallenna päiväkirjaan",
  discard: "Hylkää",

  moodTitle: "Puheen sävy",
  trial: "kokeilu",
  moodIntro: "Arvioi sanoista, onko puhe myönteistä, neutraalia vai kielteistä. Se voi erehtyä, eikä se ymmärrä ivaa.",
  moodService: "Selaimesi muuttaa puheen tekstiksi ja voi lähettää äänen valmistajalleen (esimerkiksi Googlelle tai Applelle).",
  moodDownload: "Sävy arvioidaan tällä laitteella. Sitä varten ladataan kerran noin 70 Mt, joten käytä Wi-Fiä.",
  moodPermission: "Kysy muilta lupa, ennen kuin kuuntelet heitä.",
  moodOn: "Ota käyttöön ja lataa",
  moodOff: "Poista käytöstä ja vapauta tila",
  moodIsOn: "Päällä. Aloita kuuntelu ja puhu.",
  moodUnsupported: "Tämä selain ei osaa muuttaa puhetta tekstiksi. Kokeile Chromea, Edgeä tai Safaria.",
  moodLoading: (percent) => `Sävyn arviointia valmistellaan: ${percent} %`,
  moodFailed: "Sävyn arviointi ei latautunut. Tarkista yhteys ja laitteen vapaa tila.",
  moodRetry: "Yritä uudelleen",
  moodErrors: {
    blocked: "Selain ei salli puheentunnistusta tällä sivulla. Tarkista mikrofonin lupa.",
    microphone: "Puheentunnistus ei saa mikrofonia käyttöönsä tässä selaimessa. Äänen korkeus mitataan silti.",
    language: "Tämä selain ei tunnista suomea.",
    network: "Puheentunnistus ei saa yhteyttä. Äänen korkeus mitataan silti.",
    failed: "Puheentunnistus lakkasi toimimasta. Äänen korkeus mitataan silti.",
  },
  moodWaiting: "Odotan sanoja.",
  moodNoWords: "Äänesi kuuluu, mutta sanoja ei tule. Voi olla, että puhelin antaa mikrofonin vain korkeuden mittaukselle.",
  moodSent: "Äänen korkeus mitataan tällä laitteella. Selain voi lähettää puheen valmistajansa palveluun tekstiksi muutettavaksi.",
  moodNotKept: "Tekstiä ei tallenneta.",
  moods: { positive: "Myönteinen", neutral: "Neutraali", negative: "Kielteinen" },
  mostly: { positive: "Enimmäkseen myönteistä", neutral: "Enimmäkseen neutraalia", negative: "Enimmäkseen kielteistä", mixed: "Sekä myönteistä että kielteistä" },

  churchTitle: "Kirkon ääniä",
  approx: "noin",
  churchNote: "Sovelluksen tekemiä ääniä, ei nauhoituksia.",
  churchSources: "Mistä luvut tulevat",

  settings: "Asetukset",
  tolerance: "Kuinka läheltä kelpaa",
  sensitivity: "Mikrofonin herkkyys",
  low: "Pieni",
  medium: "Keski",
  high: "Suuri",
  octaves: "Laske mukaan muut oktaavit",
  octavesHelp: "Matala ääni voi hyräillä 216 Hz, kun tavoite on 432 Hz: sama sävel oktaavia alempana.",

  heardAt: (hz, longest) => `Kuultu ${hz} Hz, pisin pito ${longest}`,

  tonesTitle: "Kuuntele sävelet",
  tonesIntro:
    "Soita sävel, opettele sen korkeus ja etsi se sitten omalla äänelläsi. Aloita hiljaa: tasainen ääni kuulostaa musiikkia voimakkaammalta.",
  play: "Soita",
  volume: "Voimakkuus",
  playAll: "Soita kaikki viisi yhdessä",
  stopAll: "Lopeta kaikki viisi",
  anyFrequency: "Mikä tahansa taajuus:",
  playHz: (hz) => `Soita ${hz} Hz`,
  playing: (what) => `Soi: ${what}`,
  allFive: "kaikki viisi säveltä",

  journalIntro: "Tallentamasi istunnot. Ne pysyvät tässä selaimessa, kunnes poistat ne tai tyhjennät selaimen tiedot.",
  journalEmpty: "Täällä ei ole vielä mitään. Kuuntele hetki, lopeta ja tallenna istunto.",
  goListen: "Siirry kuuntelemaan",
  deleted: "Istunto poistettu.",
  undo: "Kumoa",
  remove: "Poista",
  listenedFor: (duration) => `Kuunneltu ${duration}`,

  share: "Jaa",
  copied: "Linkki kopioitu",
  shareTitle: "AngelicVoices-istunto",
  shareLink: "Linkki tähän istuntoon",
  sharedTitle: "Jaettu istunto",
  sharedText: "Joku kuunteli ääntään ja lähetti sinulle tuloksen.",
  sharedPage: "Jaettu istunto",
  brokenTitle: "Linkki on vajaa",
  brokenText: "Istunto on tallennettu itse linkkiin, ja siitä puuttuu osa. Pyydä linkki uudelleen ja kopioi se kokonaan.",
  tryIt: "Kokeile itse",
};

export const MESSAGES: Record<Language, Messages> = { en, fi };

export const LanguageContext = createContext<Language>("en");

/** The texts of the current language, and numbers written its way. */
export function useText() {
  const language = useContext(LanguageContext);
  return useMemo(
    () => ({
      language,
      t: MESSAGES[language],
      num: (value: number, digits = 0) => formatNumber(value, digits, language),
      duration: (seconds: number) => formatDuration(seconds, language),
      date: (ms: number) => formatDate(ms, language),
      note: (hz: number) => noteLabel(hz, language),
    }),
    [language],
  );
}

export const formatNumber = (value: number, digits: number, language: Language) =>
  value.toFixed(digits).replace(".", language === "fi" ? "," : ".");

/** Nearest note in standard tuning (A4 = 440 Hz), e.g. "A4 −32 cents". Finnish calls B "H" and B♭ "B". */
export function noteLabel(hz: number, language: Language): string {
  const { noteNames, cents } = MESSAGES[language];
  const midi = 69 + 12 * Math.log2(hz / 440);
  const nearest = Math.round(midi);
  const off = Math.round((midi - nearest) * 100);
  const name = `${noteNames[((nearest % 12) + 12) % 12]}${Math.floor(nearest / 12) - 1}`;
  return off ? `${name} ${off > 0 ? "+" : "−"}${cents(Math.abs(off))}` : name;
}
