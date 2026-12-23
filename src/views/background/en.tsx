export function BackgroundEn() {
  return (
    <article className="background">
      <header className="page-head">
        <h1>Where the tones come from</h1>
        <p>
          The meanings in this app come from the sound-healing tradition. They are beliefs, not medical facts. The measurements are
          real: when the dial reads 432.0 Hz, that is what the microphone heard.
        </p>
      </header>

      <div className="topics">
        <section>
          <h2>The solfeggio tones are modern</h2>
          <p>
            528, 639 and 741 Hz belong to a set known as the solfeggio frequencies. Joseph Puleo derived the numbers from the Bible in
            the 1970s by adding up digits, and Leonard Horowitz made them famous in his books. They are often called ancient, but{" "}
            <a href="https://skeptoid.com/episodes/474">there is no historical record of that</a>. 963 Hz is a later addition to the
            set.
          </p>
        </section>
        <section>
          <h2>432 or 440?</h2>
          <p>
            Tuning used to vary from town to town. Verdi preferred an A of 432 Hz. An international meeting in London settled on 440 Hz
            in 1939, and it <a href="https://en.wikipedia.org/wiki/A440_(pitch_standard)">became an ISO standard</a> in 1955. The story
            that the Nazis imposed 440 Hz to unsettle people is a later claim without evidence.
          </p>
        </section>
        <section>
          <h2>Pitches used in churches</h2>
          <p>
            Churches never shared one sacred frequency; each organ had its own pitch. German organs of Bach's time had an A of{" "}
            <a href="https://en.wikipedia.org/wiki/Concert_pitch">roughly 460 to 470 Hz</a>, the tuning fork of the Versailles chapel
            organ gives 390 Hz, and baroque ensembles have now agreed on 415 Hz. For bells the number is the strike note, the pitch you
            hear: <a href="https://de.wikipedia.org/wiki/Petersglocke">a C for St. Peter's Bell in Cologne</a> and{" "}
            <a href="https://en.wikipedia.org/wiki/Bells_of_Notre-Dame_de_Paris">an F♯ for Emmanuel in Notre-Dame</a>. The hertz for
            both bells are worked out from those notes.
          </p>
        </section>
        <section>
          <h2>What has been studied</h2>
          <p>
            Little, and in small groups. In{" "}
            <a href="https://scirp.org/journal/paperinformation?paperid=87146">a 2018 study of nine people</a>, the stress hormone cortisol
            fell after music tuned to 528 Hz. In <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9534204">a 2022 pilot with emergency nurses</a>,
            breathing rate and blood pressure fell after music at 432 Hz. Neither is enough to show that the frequency itself matters,
            and nothing shows that sound repairs DNA.
          </p>
        </section>
        <section>
          <h2>Low sound as therapy</h2>
          <p>
            A separate field uses deep vibration felt through a chair or bed. The Finnish physioacoustic method, developed by Petri
            Lehikoinen, works between 27 and 113 Hz, far below the tones here, and needs its own equipment. Read more about{" "}
            <a href="https://en.wikipedia.org/wiki/Vibroacoustic_therapy">vibroacoustic therapy</a>.
          </p>
        </section>
        <section>
          <h2>How the app listens</h2>
          <p>
            It takes a slice of sound about a tenth of a second long and looks for the length of one vibration, a method called YIN. For
            a steady note the result is accurate to a fraction of a hertz. It follows one note at a time, so chords and full songs give
            jumpy readings.
          </p>
        </section>
        <section>
          <h2>How to read the halo</h2>
          <p>
            One turn around the halo is one octave, with 432 Hz at the top and pitch rising clockwise. The bead is the note you are
            making, and the thin rays show all the sound in the room. A tone counts once you have held it for half a second.
          </p>
        </section>
        <section>
          <h2>What the figures about your voice mean</h2>
          <p>
            The typical pitch is the middle one: half of the time your voice was lower, half higher. It stayed inside the usual range
            for 80 percent of the time. Speech rises and falls all the time, so these say more about a voice than any single reading.
          </p>
        </section>
        <section>
          <h2>How the mood of speech is judged</h2>
          <p>
            This is a trial, and off until you turn it on. The browser turns speech into text, and may use its maker's service for it. A
            language model on your device then judges each phrase from the words alone; it does not listen to how you say them. In a test
            with 500 written Finnish sentences, it told positive from negative in 84 percent of them. The text disappears when
            you close the page. The model is a smaller version of{" "}
            <a href="https://huggingface.co/Horizon-Labs/multilingual-sentiment-small">multilingual-sentiment-small</a>.
          </p>
        </section>
      </div>
    </article>
  );
}
