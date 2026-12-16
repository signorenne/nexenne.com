---
name: Nicolò Plebani
role: Software Architect
photo: /profile.webp
accent: "#2e5266"

labels:
  subtitle: "/resume · curriculum vitae"
  title: Resume
  download: Print or save as PDF
  born: Date of birth
  experience: Professional Experience
  earlier: Earlier experience
  date: Period
  location: Location
  projects: Projects
  one_line: In one sentence
  skills: Skills
  education: Education
  languages: Languages
  writing: Technical writing
  off_screen: Personal interests
  consent: Privacy consent
  ats:
    title: ATS resume
    link: ATS version
    back: Back to the full resume
    summary: Professional Summary
    experience: Work Experience
    projects: Projects
    skills: Skills
    education: Education
    languages: Languages
    awards: Awards
    writing: Technical Writing
    tags: Key skills

contact:
  website: nexenne.com
  github: github.com/signorenne
  location: "Bergamo, Italy"

quote: |
  I am a Software Architect. I turn product requirements and hardware
  constraints into firmware, HMIs, native and web applications, and libraries: I
  define APIs, protocols, and system flows and validate them on real hardware.
  Core stack: C/C++, Qt/QML, real-time systems, Embedded Linux.

motto: "Do a thing well, or do not do it at all."

experience:
  - role: "Software Architect / Firmware Developer"
    company: Work Louder
    date: "December 2025 - present"
    location: "Remote, Canada"
    current: true
    headline: "Firmware and HMIs for six products, including Nomad [E] 2 and Framer F1."
    points:
      - "Delivered longer battery life, faster response, and more stable connections across the product line."
      - "Made the firmware of the whole product line easier to maintain, diagnose, and validate on the device."
      - "For Codex Micro (OpenAI x Work Louder), built the link to Codex, the status LED feedback, and input handling, and took part in architecture decisions."
      - "Wrote the entire firmware of Nomad [E] 2 and XYZ Work Board r2; on Creator Micro 2 and Knob1, fixed user-facing bugs and shipped new features."
    tags:
      [
        Software architecture,
        Embedded firmware,
        C/C++,
        API design,
        HMI,
        Hardware/software integration,
        Validation
      ]

  - role: "Embedded Software Engineer"
    company: "Re:Lab"
    date: "January 2025 - present"
    location: "Treviglio, Italy"
    current: true
    headline: "Embedded software and HMI for the SDF DEUTZ-FAHR Series 8 TTV iCluster."
    points:
      - "Wrote software specifications and built the system as well as the HMI."
      - "Built operator pages and reusable UI components for the 15-inch cluster, launched at Agritechnica 2025 and now in production tractors."
      - "Connected machine data to the interface and made the UI smoother and more readable for the operator."
      - "Solved integration issues on the real display, helping the team deliver faster."
    tags:
      [
        Embedded software,
        Qt/QML,
        HMI,
        Software design,
        System integration,
        Code review,
        Validation
      ]

  - role: "Founder / Artisan"
    company: NicoLab
    date: "October 2023 - February 2024"
    location: "Chiuduno, Italy"
    brief: true
    headline: "Founded and managed a sole proprietorship specializing in the processing and finishing of fashion accessories for third-party clients."
    points:
      - "Managed clients, planning, deadlines, quality, and operational priorities, taking direct responsibility for final results."
      - "Handled operational, administrative, and commercial activities and independently managed unexpected issues and non-conformities."
    tags: [Client management, Planning, Quality control, Administration]

  - role: "Artisan"
    company: Giosmalt
    date: "January 2019 - September 2024"
    location: "Chiuduno, Italy"
    brief: true
    headline: "Worked in the family's artisan business, contributing to production and day-to-day operations."
    points:
      - "Handled production, quality control, delivery planning, and administrative activities."
      - "Managed priorities, resources, and unexpected issues in a real production environment, developing autonomy and operational responsibility."
    tags: [Production, Organization, Resource management, Quality control]

  - role: "IT Intern"
    company: Italtrans
    date: "June 2018 - August 2018"
    location: "Calcinate, Italy"
    brief: true
    points:
      - "Handled user support, tickets, workstation upgrades, and hardware maintenance."
    tags: [IT support, Hardware, Ticketing, Internship]

  - role: "Programmer"
    company: Garmsafe
    date: "November 2016 - January 2018"
    location: "Bergamo, Italy"
    brief: true
    headline: "Led software development for a simulated training enterprise project, turning a hardware prototype into a working demonstration."
    points:
      - "Designed and developed software to acquire and process data from ultrasonic sensors."
      - "Coordinated a team of four through the final presentation, contributing to a first-place finish in the IFS competition."
    tags: [Arduino, Sensors, Coordination, Teamwork]

projects:
  - name: Nexenne Library
    kind: Personal · open source
    date: "2026 - present"
    location: "Bergamo, Italy"
    current: true
    headline: "A C++23 library you adopt one module at a time, with no hidden dependencies."
    points:
      - "Developing a complete modular library in modern C++23, with STL-style APIs and Doctest tests: utilities, containers, HAL, CAN, and more."
    link: github.com/signorenne/nexenne
    tags: [C++23, Software architecture, API design, CMake, Doctest]

  - name: TrackOMatic
    kind: Personal · archived · open source
    date: "November 2022 - February 2023"
    location: "Chiuduno, Italy"
    headline: "Native Android tracker for runs and hikes: live route, statistics, cloud sync."
    points:
      - "Kept tracking alive in the background through a foreground service and a Flow location pipeline; built end to end with Compose, Hilt, and Firebase."
    link: github.com/signorenne/trackomatic
    tags: ["Clean Architecture", MVVM, Firebase, Kotlin, Android]

skills:
  - title: Languages
    items:
      [C, C++23, Python, Kotlin, TypeScript, Bash]
    more: [Java]
  - title: Firmware and embedded
    items:
      [
        ESP32 / ESP-IDF,
        FreeRTOS,
        Embedded Linux,
        Real-time systems,
        Power and battery management
      ]
    more: ["Input handling and LED feedback (keys, encoders, touch, RGB)"]
  - title: Protocols and interfaces
    items:
      [
        USB HID / CDC (TinyUSB),
        BLE / GATT (NimBLE),
        CAN / CAN FD,
        "UART, I²C, SPI",
        "TCP/IP, MQTT",
        RPC and message framing (CRC)
      ]
    more: []
  - title: HMI and applications
    items: [Qt / QML, LVGL, OpenGL / GLSL, Android (Jetpack Compose), SvelteKit]
    more: [SDL, REST APIs, Firebase, MongoDB, MySQL]
  - title: Architecture and design
    items:
      [
        Abstraction and API design,
        Protocol architecture,
        Modular component design,
        HW/SW integration,
        Event-driven architecture,
        Resource-constrained design
      ]
    more: [State and flow modeling, Hardware abstraction]
  - title: Tooling and quality
    items:
      [
        Git,
        GitHub Actions,
        CMake,
        Conan,
        GDB,
        ASan / UBSan,
        Unit testing,
        Doctest,
        Regression testing,
        On-device validation,
        Hardware bring-up,
        Logic analyzer,
        Doxygen,
        Root cause analysis
      ]
    more: [Gradle, "Linux networking (nftables, WireGuard)"]
  - title: Professional approach
    items: []
    more: [Problem solving, Leadership, Technical communication, Technical autonomy]

education:
  - degree: Bachelor's Degree in Computer Science
    school: University of Milano-Bicocca
    date: "October 2022 - 2027 (expected)"
  - degree: Technical High School Diploma in Computer Science
    school: "I.T.I.S. P. Paleocapa - Bergamo"
    date: "September 2013 - June 2018"

languages:
  - name: Italian
    level: Native
  - name: English
    level: B2

awards:
  - title: "IFS · 1st place"
    year: "2018"
    body: "First prize in the IFS (simulated training enterprise) competition with Garmsafe's BlindStrip, a working prototype built as a team."

writing:
  body: "{count} articles: embedded systems (CAN, USB, BLE), modern C++, computer graphics, Linux, and more, in English and Italian."
  link: nexenne.com/blog

hobbies: [Hiking, Calisthenics, Skiing, Writing]

consent: |
  I authorize the processing of my personal data for recruitment and personnel
  selection purposes in accordance with Regulation (EU) 2016/679 (GDPR) and
  Italian Legislative Decree 196/2003, as amended by Legislative Decree 101/2018.
---
