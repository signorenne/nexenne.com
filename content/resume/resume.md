---
name: Nicolò Plebani
role: Software Architect
photo: /profile.webp
accent: "#2e5266"

labels:
  subtitle: "/resume · curriculum vitae"
  title: Curriculum
  download: Stampa o salva in PDF
  born: Data di nascita
  experience: Esperienza professionale
  earlier: Esperienze precedenti
  date: Periodo
  location: Luogo
  projects: Progetti
  one_line: In una frase
  skills: Competenze
  education: Formazione
  languages: Lingue
  writing: Scrittura tecnica
  off_screen: Interessi personali
  consent: Consenso privacy
  ats:
    title: Curriculum ATS
    link: Versione ATS
    back: Torna al curriculum completo
    summary: Profilo professionale
    experience: Esperienza professionale
    projects: Progetti
    skills: Competenze
    education: Formazione
    languages: Lingue
    awards: Riconoscimenti
    writing: Scrittura tecnica
    tags: Competenze chiave

contact:
  website: nexenne.com
  github: github.com/signorenne
  location: "Bergamo, Italia"

quote: |
  Sono un Software Architect. Trasformo requisiti di prodotto e vincoli
  hardware in firmware, HMI, applicazioni native e web e librerie, definendo
  API, protocolli e flussi di sistema e validandoli sul dispositivo reale. Stack
  principale: C/C++, Qt/QML, sistemi real-time, Embedded Linux.

motto: "Una cosa deve essere fatta bene, altrimenti è meglio non farla."

experience:
  - role: "Software Architect / Sviluppatore firmware"
    company: Work Louder
    date: "dicembre 2025 - in corso"
    location: "Da remoto, Canada"
    current: true
    headline: "Firmware e HMI per sei prodotti, tra cui Nomad [E] 2 e Framer F1."
    points:
      - "Ho migliorato autonomia, reattività e stabilità di connessione in tutta la gamma."
      - "Ho reso il firmware di tutta la linea di prodotti più facile da mantenere, diagnosticare e validare sul dispositivo."
      - "Per Codex Micro (OpenAI x Work Louder) ho realizzato il link con Codex, il feedback LED di stato e la gestione input, partecipando alle scelte di architettura."
      - "Ho scritto l'intero firmware di Nomad [E] 2 e XYZ Work Board r2; su Creator Micro 2 e Knob1 ho corretto bug visibili all'utente e rilasciato nuove funzioni."
    tags:
      [
        Software architecture,
        Firmware embedded,
        C/C++,
        API design,
        HMI,
        Integrazione hardware/software,
        Validazione
      ]

  - role: "Embedded Software Engineer"
    company: "Re:Lab"
    date: "gennaio 2025 - in corso"
    location: "Treviglio, Italia"
    current: true
    headline: "Software embedded e HMI per l'iCluster DEUTZ-FAHR Serie 8 TTV di SDF."
    points:
      - "Ho scritto specifiche software e sviluppato il sistema oltre all'HMI."
      - "Ho realizzato pagine operatore e componenti UI riusabili del cluster da 15 pollici, lanciato ad Agritechnica 2025 e oggi sui trattori di serie."
      - "Ho collegato i dati macchina all'interfaccia, rendendo la UI più fluida e più facile da leggere per l'operatore."
      - "Ho risolto problemi di integrazione sul display reale, aiutando il team a consegnare più velocemente."
    tags:
      [
        Software embedded,
        Qt/QML,
        HMI,
        Software design,
        System integration,
        Code review,
        Validazione
      ]

  - role: "Fondatore / Artigiano"
    company: NicoLab
    date: "ottobre 2023 - febbraio 2024"
    location: "Chiuduno, Italia"
    brief: true
    headline: "Ho avviato e gestito un'impresa individuale specializzata nella lavorazione e rifinitura di accessori moda per conto terzi."
    points:
      - "Ho gestito clienti, pianificazione, scadenze, qualità e priorità operative, assumendo responsabilità diretta sul risultato finale."
      - "Ho seguito attività operative, amministrative e commerciali e gestito autonomamente imprevisti e non conformità."
    tags: [Gestione clienti, Pianificazione, Controllo qualità, Amministrazione]

  - role: "Artigiano"
    company: Giosmalt
    date: "gennaio 2019 - settembre 2024"
    location: "Chiuduno, Italia"
    brief: true
    headline: "Ho lavorato nell'azienda artigiana di famiglia, contribuendo alla produzione e alla gestione quotidiana delle attività."
    points:
      - "Ho seguito produzione, controllo qualità, organizzazione delle consegne e attività amministrative."
      - "Ho gestito priorità, risorse e imprevisti in un contesto produttivo reale, sviluppando autonomia e responsabilità operativa."
    tags: [Produzione, Organizzazione, Gestione risorse, Controllo qualità]

  - role: "Stagista informatico"
    company: Italtrans
    date: "giugno 2018 - agosto 2018"
    location: "Calcinate, Italia"
    brief: true
    points:
      - "Ho gestito assistenza agli utenti, ticket, aggiornamenti e manutenzione hardware delle postazioni aziendali."
    tags: [Supporto IT, Hardware, Ticketing, Stage]

  - role: "Programmatore"
    company: Garmsafe
    date: "novembre 2016 - gennaio 2018"
    location: "Bergamo, Italia"
    brief: true
    headline: "Ho guidato lo sviluppo software di un progetto di Impresa Formativa Simulata, trasformando un prototipo hardware in una dimostrazione funzionante."
    points:
      - "Ho progettato e sviluppato il software per acquisire ed elaborare dati provenienti da sensori a ultrasuoni."
      - "Ho coordinato un team di quattro persone fino alla presentazione finale, contribuendo alla vittoria del primo premio nel concorso IFS."
    tags: [Arduino, Sensori, Coordinamento, Lavoro di squadra]

projects:
  - name: Nexenne Library
    kind: Personale · open source
    date: "2026 - in corso"
    location: "Bergamo, Italia"
    current: true
    headline: "Libreria C++23 da adottare un modulo alla volta, senza dipendenze nascoste."
    points:
      - "Sto sviluppando una libreria modulare completa in C++23 moderno, con API in stile STL e test Doctest: utility, container, HAL, CAN e altro."
    link: github.com/signorenne/nexenne
    tags: [C++23, Software architecture, API design, CMake, Doctest]

  - name: TrackOMatic
    kind: Personale · archiviato · open source
    date: "novembre 2022 - febbraio 2023"
    location: "Chiuduno, Italia"
    headline: "App Android nativa per corsa e trekking: percorso live, statistiche, sync cloud."
    points:
      - "Ho tenuto vivo il tracking in background con un foreground service e una pipeline di posizioni su Flow; ho sviluppato tutta l'app con Compose, Hilt e Firebase."
    link: github.com/signorenne/trackomatic
    tags: ["Clean Architecture", MVVM, Firebase, Kotlin, Android]

skills:
  - title: Linguaggi
    items:
      [C, C++23, Python, Kotlin, TypeScript, Bash]
    more: [Java]
  - title: Firmware ed embedded
    items:
      [
        ESP32 / ESP-IDF,
        FreeRTOS,
        Embedded Linux,
        Sistemi real-time,
        Gestione alimentazione e batteria
      ]
    more: ["Gestione input e feedback LED (tasti, encoder, touch, RGB)"]
  - title: Protocolli e interfacce
    items:
      [
        USB HID / CDC (TinyUSB),
        BLE / GATT (NimBLE),
        CAN / CAN FD,
        "UART, I²C, SPI",
        "TCP/IP, MQTT",
        RPC e framing dei messaggi (CRC)
      ]
    more: []
  - title: HMI e applicazioni
    items: [Qt / QML, LVGL, OpenGL / GLSL, Android (Jetpack Compose), SvelteKit]
    more: [SDL, REST API, Firebase, MongoDB, MySQL]
  - title: Architettura e progettazione
    items:
      [
        Progettazione di astrazioni e API,
        Architettura dei protocolli,
        Progettazione di componenti modulari,
        Integrazione HW/SW,
        Architetture event-driven,
        Progettazione sotto vincoli di risorse
      ]
    more: [Modellazione di stati e flussi, Astrazione hardware]
  - title: Strumenti e qualità
    items:
      [
        Git,
        GitHub Actions,
        CMake,
        Conan,
        GDB,
        ASan / UBSan,
        Unit test,
        Doctest,
        Test di regressione,
        Validazione sul device,
        Bring-up hardware,
        Analizzatore logico,
        Doxygen,
        Root cause analysis
      ]
    more: [Gradle, "Networking Linux (nftables, WireGuard)"]
  - title: Approccio professionale
    items: []
    more: [Problem solving, Leadership, Comunicazione tecnica, Autonomia tecnica]

education:
  - degree: Laurea triennale in Informatica
    school: Università di Milano-Bicocca
    date: "ottobre 2022 - 2027 (prevista)"
  - degree: Diploma di perito informatico
    school: "I.T.I.S. P. Paleocapa - Bergamo"
    date: "settembre 2013 - giugno 2018"

languages:
  - name: Italiano
    level: Madrelingua
  - name: Inglese
    level: B2

awards:
  - title: "IFS · 1° posto"
    year: "2018"
    body: "Primo premio nel concorso IFS (Impresa Formativa Simulata) con Garmsafe e il progetto BlindStrip, un prototipo funzionante sviluppato in team."

writing:
  body: "{count} articoli: sistemi embedded (CAN, USB, BLE), C++ moderno, computer grafica, Linux e altro, in italiano e inglese."
  link: nexenne.com/it/blog

hobbies: [Escursionismo, Calisthenics, Sci, Scrittura]

consent: |
  Autorizzo il trattamento dei miei dati personali ai fini della selezione del
  personale e delle attività di recruiting, ai sensi del Regolamento (UE) 2016/679
  (GDPR) e del D.Lgs. 196/2003, come modificato dal D.Lgs. 101/2018.
---
