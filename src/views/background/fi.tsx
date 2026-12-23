export function BackgroundFi() {
  return (
    <article className="background">
      <header className="page-head">
        <h1>Mistä sävelet tulevat</h1>
        <p>
          Sovelluksen kertomat merkitykset tulevat äänihoidon perinteestä. Ne ovat uskomuksia, eivät lääketieteellisiä tosiasioita.
          Mittaukset ovat oikeita: kun mittarissa lukee 432,0 Hz, juuri sen mikrofoni kuuli.
        </p>
      </header>

      <div className="topics">
        <section>
          <h2>Solfeggio-sävelet ovat nykyajan keksintö</h2>
          <p>
            528, 639 ja 741 Hz kuuluvat niin sanottuihin solfeggio-taajuuksiin. Joseph Puleo johti luvut Raamatusta 1970-luvulla
            laskemalla numeroita yhteen, ja Leonard Horowitz teki ne tunnetuiksi kirjoissaan. Niitä sanotaan usein ikivanhoiksi, mutta{" "}
            <a href="https://skeptoid.com/episodes/474">siitä ei ole historiallista näyttöä</a>. 963 Hz on lisätty joukkoon myöhemmin.
          </p>
        </section>
        <section>
          <h2>432 vai 440?</h2>
          <p>
            Viritys vaihteli ennen kaupungista toiseen. Verdi piti parempana A:ta, joka on 432 Hz. Kansainvälinen kokous Lontoossa
            päätyi 440 hertsiin vuonna 1939, ja siitä{" "}
            <a href="https://en.wikipedia.org/wiki/A440_(pitch_standard)">tuli ISO-standardi</a> vuonna 1955. Tarina, jonka mukaan natsit
            määräsivät 440 hertsin häiritsemään ihmisiä, on myöhempi väite vailla todisteita.
          </p>
        </section>
        <section>
          <h2>Kirkoissa käytetyt viritykset</h2>
          <p>
            Kirkoilla ei ole koskaan ollut yhteistä pyhää taajuutta, vaan jokaisilla uruilla oli oma vireensä. Bachin ajan saksalaisissa
            uruissa A oli <a href="https://en.wikipedia.org/wiki/Concert_pitch">suunnilleen 460–470 Hz</a>, Versailles'n kappelin urkujen
            äänirauta antaa 390 Hz, ja barokkiyhtyeet ovat nykyään sopineet 415 hertsistä. Kelloissa luku on lyöntisävel eli se korkeus,
            jonka kuulet: <a href="https://de.wikipedia.org/wiki/Petersglocke">Kölnin Pietarinkellossa C</a> ja{" "}
            <a href="https://en.wikipedia.org/wiki/Bells_of_Notre-Dame_de_Paris">Notre-Damen Emmanuel-kellossa F♯</a>. Kellojen hertsit
            on laskettu näistä sävelistä.
          </p>
        </section>
        <section>
          <h2>Mitä on tutkittu</h2>
          <p>
            Vähän ja pienillä ryhmillä.{" "}
            <a href="https://scirp.org/journal/paperinformation?paperid=87146">Yhdeksän ihmisen tutkimuksessa</a> vuonna 2018
            stressihormoni kortisoli laski, kun kuunneltiin 528 hertsiin viritettyä musiikkia.{" "}
            <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9534204">Päivystyksen hoitajien pilottitutkimuksessa</a> vuonna 2022
            hengitystiheys ja verenpaine laskivat 432 hertsin musiikin jälkeen. Kumpikaan ei riitä osoittamaan, että juuri taajuudella
            olisi merkitystä, eikä mikään osoita äänen korjaavan DNA:ta.
          </p>
        </section>
        <section>
          <h2>Matala ääni hoitona</h2>
          <p>
            Oma alansa on syvä värähtely, joka tuntuu tuolin tai sängyn läpi. Petri Lehikoisen kehittämä suomalainen fysioakustinen
            menetelmä toimii 27–113 hertsin alueella, paljon näitä säveliä matalammalla, ja vaatii omat laitteensa. Lue lisää{" "}
            <a href="https://en.wikipedia.org/wiki/Vibroacoustic_therapy">vibroakustisesta hoidosta</a> (englanniksi).
          </p>
        </section>
        <section>
          <h2>Miten sovellus kuuntelee</h2>
          <p>
            Se ottaa äänestä noin sekunnin kymmenesosan pätkän ja etsii yhden värähdyksen pituuden. Menetelmän nimi on YIN. Tasaisesta
            sävelestä tulos on tarkka hertsin murto-osan verran. Sovellus seuraa yhtä säveltä kerrallaan, joten soinnuista ja kokonaisista
            kappaleista lukema hyppii.
          </p>
        </section>
        <section>
          <h2>Miten kehää luetaan</h2>
          <p>
            Yksi kierros on yksi oktaavi. 432 Hz on ylhäällä, ja sävel nousee myötäpäivään. Pallo on sävel, jota pidät, ja ohuet säteet
            näyttävät kaiken huoneen äänen. Sävel lasketaan mukaan, kun olet pitänyt sitä puoli sekuntia.
          </p>
        </section>
        <section>
          <h2>Mitä äänesi luvut kertovat</h2>
          <p>
            Tyypillinen korkeus on keskimmäinen: puolet ajasta äänesi oli matalampi, puolet korkeampi. Tavallisella välillä se pysyi 80
            prosenttia ajasta. Puhe nousee ja laskee koko ajan, joten nämä kertovat äänestä enemmän kuin mikään yksittäinen lukema.
          </p>
        </section>
        <section>
          <h2>Miten puheen sävy arvioidaan</h2>
          <p>
            Tämä on kokeilu, ja se on pois päältä, kunnes otat sen käyttöön. Selain muuttaa puheen tekstiksi ja voi käyttää siihen
            valmistajansa palvelua. Laitteellasi toimiva kielimalli arvioi sitten jokaisen lauseen pelkistä sanoista; äänensävyä se ei
            kuuntele. Kokeessa, jossa oli 500 kirjoitettua suomenkielistä lausetta, se erotti myönteisen kielteisestä 84
            prosentissa. Teksti katoaa, kun suljet sivun. Malli on pienennetty versio mallista{" "}
            <a href="https://huggingface.co/Horizon-Labs/multilingual-sentiment-small">multilingual-sentiment-small</a>.
          </p>
        </section>
      </div>
    </article>
  );
}
