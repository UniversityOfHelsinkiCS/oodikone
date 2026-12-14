export const courseStatisticsToolTips = {
  tables: {
    ATTEMPTS: `
**Table - Attempts**

Taulukko näyttää suorituskerrat lukuvuositasolla. Samalla opiskelijalla voi olla useampia suorituskertoja.
Hyväksytyt suoritukset sisältävät arvosanat 1-5 sekä arvosanan Hyv. (sarakkeessa Pass).
Hylätyt suoritukset sisältävät arvosanat Hyl. ja 0, sekä suoritukset, joille opettaja on antanut merkinnän
"Luop" (Luopunut suorituksesta) tai "Eisa" (Ei saapunut tenttiin).

Käyttämällä vipua "Show grades" saa näkyviin suorituskertojen arvosanajakauman.
Käyttämällä vipua "Separate semesters" suoritukset jaetaan kevät- ja syyslukukausien mukaan.
`,
    STUDENTS: `
**Table - Students**

Taulukko näyttää opiskelijat, jotka ovat ilmoittautuneet tai suorittaneet opintojakson. Opiskelija merkataan ensimmäiselle lukuvuodelle, jolla hänellä on suoritus tarkasteltavan aikavälin sisällä. Tarkasteltavaa aikaväliä voi muokata ohieman ylempänä sivulla *Statistics by time range* -osiossa. Oletuksena valittuna on kaikki lukuvuodet joilla kurssilla on ilmoittautumisia tai suorituksia, jolloin taulukko näyttää opiskelijoiden ensimmäisen suorituksen.

**Esimerkki:** opiskelija joka on yrittänyt kurssia syksyllä 2017 ja saanut silloin hylätyn arvosanan, mutta läpäissyt kurssin
myöhemmin keväällä 2019, tulisi merkityksi lukuvuodelle 2017-2018 (mikäli valittu aikaväli sisältäisi molemmat lukuvuodet). Jos ylempänä valittu aikaväli ei sisältäisi lukuvuotta 2017-2018, mutta sisältäisi lukuvuoden 2018-2019, opiskelija tulisi merkityksi lukuvuodelle 2018-2019.
`,
  },
  passRate: {
    ATTEMPTS: `
**Pass rate - Attempts**

Graafi näyttää suorituskerrat lukuvuositasolla jaoteltuina hyväksyttyihin ja hylättyihin suorituksiin.
Hyväksytyt suoritukset sisältävät arvosanat 1-5 sekä arvosanan Hyv.
Hylätyt suoritukset sisältävät arvosanat Hyl. ja 0, sekä suoritukset, joille opettaja on antanut merkinnän
"Luop" (Luopunut suorituksesta) tai "Eisa" (Ei saapunut tenttiin). "Enrolled, no grade" sisältää opiskelijat,
jotka ovat ilmoittautuneet kurssille, mutta eivät ole saaneet arvosanaa.

Käyttämällä vipua "Show relative" saa näkyviin suorituskertojen suhteellisen määrän.
`,
    STUDENTS: `
**Pass rate - Students**

Graafi näyttää yksittäiset opiskelijat, jotka ovat kurssia suorittaneet.
Lukuvuosi määräytyy sen lukuvuoden perusteella, jolloin kyseinen opiskelija on ensimmäisen kerran kurssia yrittänyt.

Käyttämällä vipua "Show relative" saa näkyviin opiskelijoiden suhteellisen määrän.
`,
  },
  gradeDistribution: `
**Grade distribution**

Graafi näyttää suorituskertojen arvosanajakauman eri lukuvuosille. Arvosanaksi 0 lasketaan sekä hylätyt (Failed) arvosanat,
että kurssille ilmoittautuneet opiskelijat, joilla ei ole arvosanaa kurssista (Enrolled, no grade).
`,
}
