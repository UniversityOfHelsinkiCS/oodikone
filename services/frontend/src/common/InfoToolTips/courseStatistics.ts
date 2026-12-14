export const courseStatisticsToolTips = {
  tables: {
    ATTEMPTS: {
      fi: `
**Table - Attempts**

Taulukko näyttää suorituskerrat lukuvuositasolla. Samalla opiskelijalla voi olla useampia suorituskertoja.
Hyväksytyt suoritukset sisältävät arvosanat 1-5 sekä arvosanan Hyv. (sarakkeessa Pass).
Hylätyt suoritukset sisältävät arvosanat Hyl. ja 0, sekä suoritukset, joille opettaja on antanut merkinnän
"Luop" (Luopunut suorituksesta) tai "Eisa" (Ei saapunut tenttiin).

Käyttämällä vipua "Show grades" saa näkyviin suorituskertojen arvosanajakauman.
Käyttämällä vipua "Separate semesters" suoritukset jaetaan kevät- ja syyslukukausien mukaan.
`,
      en: `
**Table - Attempts**

The table shows attempts per academic year. A student can have several attempts.
Passed attempts include grades 1-5 and the grade Hyv. (in the Pass column).
Failed attempts include the grades Hyl. and 0, and attempts the teacher has marked as
"Luop" (withdrew from the course) or "Eisa" (did not attend the exam).

The "Show grades" toggle shows the grade distribution of the attempts.
The "Separate semesters" toggle splits the attempts into spring and autumn semesters.
`,
    },
    STUDENTS: {
      fi: `
**Table - Students**

Taulukko näyttää opiskelijat, jotka ovat ilmoittautuneet opintojaksolle tai saaneet siitä arvosanan valitulla aikavälillä. Kukin opiskelija lasketaan vain kerran. Opiskelija merkitään sille lukuvuodelle, jolla on hänen viimeisin hyväksytty suorituksensa valitulla aikavälillä, ja hänen arvosanakseen näytetään tämän suorituksen arvosana. Jos hyväksyttyä suoritusta ei ole, käytetään viimeisintä hylättyä suoritusta. Toissijaisia suorituksia ei huomioida. Jos valitulla aikavälillä on vain toissijainen suoritus, opiskelija ei näy taulukossa.

Opiskelija, jolla on valitulla aikavälillä vain ilmoittautumisia, lasketaan sarakkeeseen *Enrolled, no grade* viimeisimmän ilmoittautumisensa lukuvuodelle. Ilmoittautumiset näytetään vain Sisu-ajalta.

Aikaväliä voi muokata ylempänä sivulla *Statistics by time range* -osiossa. Oletuksena valittuna ovat kaikki lukuvuodet, joilla kurssilla on ilmoittautumisia tai suorituksia. Käyttämällä vipua "Separate semesters" lukuvuoden sijaan käytetään lukukautta.

**Esimerkki:** opiskelija on saanut kurssista hylätyn arvosanan syksyllä 2017 ja läpäissyt kurssin keväällä 2019. Jos valittu aikaväli sisältää molemmat lukuvuodet, opiskelija merkitään hyväksyttynä lukuvuodelle 2018-2019. Jos valittu aikaväli sisältää vain lukuvuoden 2017-2018, opiskelija merkitään hylättynä lukuvuodelle 2017-2018.
`,
      en: `
**Table - Students**

The table shows the students who have enrolled in the course unit or received a grade for it within the selected time range. Each student is counted only once. A student is placed in the academic year of their latest passing attainment within the selected time range, and the grade of that attainment is shown. If there is no passing attainment, the latest failed attainment is used. Secondary attainments are not counted. If the selected time range contains only a secondary attainment, the student is not shown in the table.

A student who only has enrollments within the selected time range is counted in the *Enrolled, no grade* column, in the academic year of their latest enrollment. Enrollments are shown only for the Sisu era.

The time range can be changed above in the *Statistics by time range* section. By default, all academic years with enrollments or attainments for the course are selected. With the "Separate semesters" toggle, semesters are used instead of academic years.

**Example:** a student failed the course in autumn 2017 and passed it in spring 2019. If the selected time range includes both academic years, the student is counted as passed in 2018-2019. If the selected time range includes only 2017-2018, the student is counted as failed in 2017-2018.
`,
    },
  },
  passRate: {
    ATTEMPTS: {
      fi: `
**Pass rate - Attempts**

Graafi näyttää suorituskerrat lukuvuositasolla jaoteltuina hyväksyttyihin ja hylättyihin suorituksiin.
Hyväksytyt suoritukset sisältävät arvosanat 1-5 sekä arvosanan Hyv.
Hylätyt suoritukset sisältävät arvosanat Hyl. ja 0, sekä suoritukset, joille opettaja on antanut merkinnän
"Luop" (Luopunut suorituksesta) tai "Eisa" (Ei saapunut tenttiin). "Enrolled, no grade" sisältää opiskelijat,
jotka ovat ilmoittautuneet kurssille, mutta eivät ole saaneet arvosanaa.

Käyttämällä vipua "Show relative" saa näkyviin suorituskertojen suhteellisen määrän.
`,
      en: `
**Pass rate - Attempts**

The chart shows attempts per academic year, divided into passed and failed attempts.
Passed attempts include grades 1-5 and the grade Hyv.
Failed attempts include the grades Hyl. and 0, and attempts the teacher has marked as
"Luop" (withdrew from the course) or "Eisa" (did not attend the exam). "Enrolled, no grade" includes students
who have enrolled in the course but have not received a grade.

The "Show relative" toggle shows the relative share of the attempts.
`,
    },
    STUDENTS: {
      fi: `
**Pass rate - Students**

Graafi näyttää opiskelijat jaoteltuina hyväksyttyihin, hylättyihin ja ilmoittautuneisiin, joilla ei ole arvosanaa.
Kukin opiskelija lasketaan kerran samalle lukuvuodelle kuin *Student statistics* -taulukossa: viimeisimmän hyväksytyn
suorituksen lukuvuodelle valitulla aikavälillä, tai sen puuttuessa viimeisimmän hylätyn suorituksen lukuvuodelle.

Käyttämällä vipua "Show relative" saa näkyviin opiskelijoiden suhteellisen määrän.
`,
      en: `
**Pass rate - Students**

The chart shows students divided into passed, failed, and enrolled with no grade.
Each student is counted once, in the same academic year as in the *Student statistics* table: the year of their
latest passing attainment within the selected time range, or of their latest failed attainment if they have not passed.

The "Show relative" toggle shows the relative share of the students.
`,
    },
  },
  gradeDistribution: {
    fi: `
**Grade distribution**

Graafi näyttää suorituskertojen arvosanajakauman eri lukuvuosille. Arvosanaksi 0 lasketaan sekä hylätyt (Failed) arvosanat,
että kurssille ilmoittautuneet opiskelijat, joilla ei ole arvosanaa kurssista (Enrolled, no grade).
`,
    en: `
**Grade distribution**

The chart shows the grade distribution of attempts for each academic year. Grade 0 includes both failed grades
and students who have enrolled in the course but have no grade for it (Enrolled, no grade).
`,
  },
}
