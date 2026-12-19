import type { CurriculumSectionId, LessonStep } from '../types/course';

export type Language = 'en' | 'hi' | 'es';

export interface BiText {
  en: string;
  hi: string;
  es?: string;
}

export const SECTION_LABELS: Record<CurriculumSectionId, BiText> = {
  linux: { en: 'Linux', hi: 'लिनक्स', es: 'Linux' },
  networking: { en: 'Networking', hi: 'नेटवर्किंग', es: 'Redes' },
  kubernetes: { en: 'Kubernetes', hi: 'कुबरनेटीस', es: 'Kubernetes' },
  security: { en: 'Security', hi: 'सुरक्षा', es: 'Seguridad' },
};

export const SECTION_HINTS: Record<CurriculumSectionId, BiText> = {
  linux: { en: 'Beginner', hi: 'शुरुआती', es: 'Principiante' },
  networking: { en: 'Beginner → Adv', hi: 'शुरुआती → उन्नत', es: 'Inicio → Avanz.' },
  kubernetes: { en: 'Beginner → Adv', hi: 'शुरुआती → उन्नत', es: 'Inicio → Avanz.' },
  security: { en: 'Advanced', hi: 'उन्नत', es: 'Avanzado' },
};

export const STEP_CATEGORY_LABELS: Record<LessonStep['category'], BiText> = {
  Problem: { en: 'Problem', hi: 'समस्या', es: 'Problema' },
  Internals: { en: 'Internals', hi: 'आंतरिक संरचना', es: 'Internos' },
  Mechanism: { en: 'Mechanism', hi: 'कार्यप्रणाली', es: 'Mecanismo' },
  Flow: { en: 'Flow', hi: 'प्रवाह', es: 'Flujo' },
  Failure: { en: 'Failure', hi: 'त्रुटि / विफलता', es: 'Fallo' },
  Recap: { en: 'Recap', hi: 'सारांश', es: 'Resumen' },
};

export const MODULE_ANALOGY: Record<string, BiText> = {
  'mod-linux-os': {
    en: 'Everyday analogy: Like the building manager, security keys, and power grid inside a restaurant kitchen that keeps chefs from colliding.',
    hi: 'आसान उदाहरण: किसी रेस्तरां की रसोई के मैनेजर, सुरक्षा तालों और बिजली-पानी व्यवस्था की तरह, जो हर काम को बिना टकराव के चलाता है।',
  },
  'mod-linux-net': {
    en: 'Everyday analogy: Like postal addresses, street maps, and traffic signals that guide every letter to the exact apartment door.',
    hi: 'आसान उदाहरण: डाक के पते, शहर के नक्शे और ट्रैफ़िक सिग्नल की तरह, जो हर संदेश को बिल्कुल सही दरवाज़े तक पहुँचाते हैं।',
  },
  'mod-load-balancing': {
    en: 'Everyday analogy: Like a smart bank receptionist sending customers to whichever teller counter has the shortest line—and skipping closed counters.',
    hi: 'आसान उदाहरण: एक स्मार्ट रिसेप्शनिस्ट की तरह, जो ग्राहकों को सबसे खाली काउंटर पर भेजता है और बंद काउंटर से दूर रखता है।',
  },
  'mod-01-kernel': {
    en: 'Everyday analogy: Like soundproof glass cubicles inside one office building—each team gets its own space, budget, and desk without knowing neighbors exist.',
    hi: 'आसान उदाहरण: एक ही इमारत में अलग-अलग साउंडप्रूफ़ केबिन की तरह—हर ऐप को अपनी सुरक्षित जगह और बजट मिलता है।',
  },
  'mod-02-runtimes': {
    en: 'Everyday analogy: Like standardized shipping containers that carry the exact same packaged food safely on any truck, train, or ship.',
    hi: 'आसान उदाहरण: मानकीकृत शिपिंग कंटेनरों की तरह, जो किसी भी ट्रक, ट्रेन या जहाज़ पर एक जैसा सामान सुरक्षित पहुँचाते हैं।',
  },
  'mod-03-control-plane': {
    en: 'Everyday analogy: Like an airport air-traffic control tower with a backup logbook—always remembering how many planes should be in the sky.',
    hi: 'आसान उदाहरण: एयरपोर्ट के एयर-ट्रैफ़िक कंट्रोल टावर और लॉगबुक की तरह, जो हमेशा ध्यान रखता है कि सिस्टम में क्या चल रहा है।',
  },
  'mod-04-scheduling': {
    en: 'Everyday analogy: Like a warehouse planner choosing which shelf has enough weight capacity and room before placing new cargo.',
    hi: 'आसान उदाहरण: गोदाम के प्लानर की तरह, जो नया सामान रखने से पहले देखता है कि किस रैक पर सही जगह और क्षमता है।',
  },
  'mod-05-workloads': {
    en: 'Everyday analogy: Like adding extra checkout counters during a festival sale—and smoothly upgrading cash registers without closing the store.',
    hi: 'आसान उदाहरण: त्योहार की भीड़ में अतिरिक्त कैश काउंटर खोलने और बिना दुकान बंद किए सिस्टम अपडेट करने की तरह।',
  },
  'mod-06-networking': {
    en: 'Everyday analogy: Like a company switchboard number—customers dial one helpline number and automatically reach any available agent.',
    hi: 'आसान उदाहरण: एक मुख्य हेल्पलाइन नंबर की तरह—ग्राहक एक नंबर मिलाते हैं और कॉल अपने-आप खाली एजेंट के पास जुड़ जाती है।',
  },
  'mod-07-storage': {
    en: 'Everyday analogy: Like plugging an external hard drive or locked safe into a laptop—even if the laptop is replaced, your files stay safe.',
    hi: 'आसान उदाहरण: लैपटॉप में लगने वाली एक्सटर्नल हार्ड ड्राइव और तिजोरी की तरह—मशीन बदलने पर भी आपका डेटा सुरक्षित रहता है।',
  },
  'mod-09-troubleshooting': {
    en: 'Everyday analogy: Like a car dashboard warning light and mechanic diagnostic plug that pinpoint why an engine stalled.',
    hi: 'आसान उदाहरण: कार के डैशबोर्ड पर जलने वाली चेतावनी लाइट और मैकेनिक जांच की तरह, जो तुरंत बताती है कि खराबी कहाँ है।',
  },
  'mod-10-distros-cloud': {
    en: 'Everyday analogy: Like choosing between a compact home workshop, a rented cloud factory (AWS/Azure), or an automated assembly line.',
    hi: 'आसान उदाहरण: छोटे होम-वर्कशॉप, किराए की बड़ी क्लाउड फैक्ट्री (AWS/Azure), या ऑटोमेटेड असेंबली लाइन में से सही विकल्प चुनने जैसा।',
  },
  'mod-prod-sre': {
    en: 'Everyday analogy: Like 24/7 hospital heart-rate monitors, fire drills, and smart electricity billing so nothing breaks silently or wastes money.',
    hi: 'आसान उदाहरण: 24/7 मॉनिटरिंग, इमरजेंसी बैकअप प्लान और स्मार्ट बिजली बजट की तरह, ताकि सिस्टम कभी चुपचाप बंद न हो।',
  },
  'mod-08-security-cks': {
    en: 'Everyday analogy: Like airport ID badges, baggage X-rays, and tamper-proof seals that block intruders before and during a flight.',
    hi: 'आसान उदाहरण: एयरपोर्ट के आईडी कार्ड, बैगेज एक्स-रे और सील की तरह, जो अनधिकृत प्रवेश को हर स्तर पर रोकते हैं।',
  },
};

export const UI_TEXT = {
  brand: { en: 'Built to Orchestrate', hi: 'Built to Orchestrate' },
  nav: {
    explore: { en: 'Explore', hi: 'प्लेटफ़ॉर्म' },
    learn: { en: 'Lessons', hi: 'पाठ्यक्रम' },
    lab: { en: 'Live Labs', hi: 'लाइव लैब' },
    compare: { en: 'Compare', hi: 'तुलना' },
    cheatsheets: { en: 'Cheatsheets', hi: 'चीटशीट' },
  },
  topBar: {
    search: { en: 'Search', hi: 'खोजें' },
    switchToHindi: { en: 'हिन्दी', hi: 'English' },
    switchLangAria: {
      en: 'Switch language',
      hi: 'भाषा बदलें',
    },
    lightMode: { en: 'Switch to light mode', hi: 'लाइट मोड पर जाएँ' },
    darkMode: { en: 'Switch to dark mode', hi: 'डार्क मोड पर जाएँ' },
    toggleNav: { en: 'Toggle course navigation', hi: 'पाठ्यक्रम सूची खोलें' },
    builtByShort: { en: 'Built by @trivediayush', hi: 'निर्माता @trivediayush' },
    githubAria: {
      en: 'Built by Ayush Trivedi (@trivediayush) on GitHub',
      hi: 'Ayush Trivedi (@trivediayush) द्वारा निर्मित — GitHub प्रोफ़ाइल खोलें',
    },
  },
  explore: {
    kicker: {
      en: 'Visual Systems & Cloud Platform · 14 Modules · 65 Interactive Lessons',
      hi: 'विज़ुअल सिस्टम प्लेटफ़ॉर्म · 14 मॉड्यूल · 65 इंटरैक्टिव पाठ',
    },
    heroTitle: {
      en: 'See How Modern Apps, Networks & Kubernetes Actually Run.',
      hi: 'आधुनिक ऐप्स, नेटवर्क और कुबरनेटीस कैसे चलते हैं, लाइव देखें।',
    },
    heroSubtitleSimple: {
      en: 'No confusing jargon required. Watch animated shipping-container analogies and visual flows that explain how websites stay fast, safe, and online—even when servers break.',
      hi: 'बिना कठिन शब्दों के समझें। सरल एनिमेटेड चित्रों से देखें कि वेबसाइटें कैसे तेज़, सुरक्षित और हमेशा ऑनलाइन रहती हैं।',
    },
    heroSubtitleTech: {
      en: 'Step through 65 interactive isometric lessons and 2 live browser simulators—from Linux syscalls, TCP/IP, and L4/L7 load balancing to OCI runtimes, etcd Raft, CKA, and CKS security.',
      hi: 'लिनक्स कर्नेल, TCP/IP, लोड बैलेंसिंग, Docker/Podman, etcd Raft और CKA/CKS सुरक्षा तक 65 इंटरैक्टिव पाठ व 2 लाइव लैब।',
    },
    audienceSimple: { en: 'New to Tech (Simple Analogies)', hi: 'शुरुआती (सरल उदाहरण)' },
    audienceTech: { en: 'Engineers (Linux · Docker · K8s)', hi: 'इंजीनियर (Linux · Docker · K8s)' },
    ctaStart: { en: 'Start Guided Lessons', hi: 'पाठ्यक्रम शुरू करें' },
    ctaResume: { en: 'Continue Lesson', hi: 'जारी रखें' },
    ctaLab: { en: 'Try Live Simulator', hi: 'लाइव सिमुलेटर चलाएँ' },
    heroCaptionSimple: {
      en: 'Interactive Doodle: Click boats to send traffic, +App to scale, or Crash to watch auto-heal!',
      hi: 'इंटरैक्टिव डूडल: ट्रैफ़िक के लिए नाव पर क्लिक करें, +ऐप जोड़ें या क्रैश दबाएँ!',
    },
    heroCaptionTech: {
      en: 'Interactive Orchestrator Doodle: Dispatch L7 traffic, scale replicas, and test self-healing live.',
      hi: 'इंटरैक्टिव डूडल: लाइव ट्रैफ़िक भेजें, रेप्लिका बढ़ाएँ और सेल्फ-हीलिंग देखें।',
    },
    destinationsHeading: {
      en: 'Explore the Whole Platform in One Glance',
      hi: 'पूरा प्लेटफ़ॉर्म एक नज़र में देखें',
    },
    destinationsSub: {
      en: 'Jump straight into the part that fits what you want to learn or test right now.',
      hi: 'जो हिस्सा आप अभी सीखना या आज़माना चाहते हैं, सीधे वहाँ जाएँ।',
    },
    pillars: {
      lessonsTitle: { en: '01. Visual Lessons (65)', hi: '01. विज़ुअल पाठ (65)' },
      lessonsDescSimple: {
        en: 'Pure animated visual stories with everyday analogies—calm, clutter-free, and no code walls.',
        hi: 'आसान उदाहरणों के साथ एनिमेटेड विज़ुअल कहानियाँ—साफ़-सुथरा अनुभव, बिना किसी कोड की भीड़ के।',
      },
      lessonsDescTech: {
        en: '65 uncluttered isometric visual lessons covering Linux, networking, containers, CKA, and CKS.',
        hi: 'लिनक्स, नेटवर्किंग, कंटेनर, CKA और CKS पर 65 साफ़-सुथरे इंटरैक्टिव विज़ुअल पाठ।',
      },
      lessonsCta: { en: 'Open Visual Lessons', hi: 'पाठ खोलें' },

      labsTitle: { en: '02. Live Interactive Labs', hi: '02. लाइव इंटरैक्टिव लैब' },
      labsDescSimple: {
        en: 'Hands-on sandboxes: edit Kubernetes YAML line by line, scale a live cluster, or route traffic.',
        hi: 'प्रैक्टिकल सैंडबॉक्स: Kubernetes YAML लाइन-दर-लाइन संपादित करें, क्लस्टर स्केल करें या ट्रैफ़िक रूट करें।',
      },
      labsDescTech: {
        en: 'Dedicated Kubernetes YAML Studio (apply, rollback, helm, delete), Cluster Simulator & L4/L7 LB Lab.',
        hi: 'समर्पित Kubernetes YAML स्टूडियो (apply, rollback, helm, delete), क्लस्टर और L4/L7 LB लैब।',
      },
      labsCta: { en: 'Launch Live Labs', hi: 'लैब चलाएँ' },

      compareTitle: { en: '03. Platform Comparator', hi: '03. प्लेटफ़ॉर्म तुलना' },
      compareDescSimple: {
        en: 'Understand why companies choose Docker, Kubernetes, or AWS/Azure clouds—compared in plain tables.',
        hi: 'जानें कि कंपनियाँ Docker, Kubernetes या AWS/Azure में से किसे और क्यों चुनती हैं।',
      },
      compareDescTech: {
        en: 'Side-by-side execution stack trace across Docker, Podman, containerd, K8s, K3s, kind, EKS, and AKS.',
        hi: 'Docker, Podman, containerd, K8s, K3s, kind, EKS और AKS की परत-दर-परत तुलना।',
      },
      compareCta: { en: 'Compare 8 Engines', hi: 'तुलना देखें' },

      cheatTitle: { en: '04. Cheatsheets & Quiz', hi: '04. चीटशीट और क्विज़' },
      cheatDescSimple: {
        en: 'Quick reference cards and friendly multiple-choice checks to confirm what you understood.',
        hi: 'त्वरित रेफ़रेंस कार्ड और सरल प्रश्नोत्तरी ताकि आप अपनी समझ परख सकें।',
      },
      cheatDescTech: {
        en: 'Production CLI recipes for ss, tcpdump, docker, kubectl, CKA & CKS debugging plus scenario quizzes.',
        hi: 'प्रोडक्शन CLI कमांड्स (Linux, Docker, kubectl, CKA/CKS) और अभ्यास प्रश्नोत्तरी।',
      },
      cheatCta: { en: 'Open Cheatsheets', hi: 'चीटशीट खोलें' },
    },
    tracksHeading: {
      en: '4 Guided Learning Paths (Beginner to Production)',
      hi: '4 चरणबद्ध सीखने के मार्ग (शुरुआती से प्रोडक्शन तक)',
    },
    tracksSub: {
      en: 'Pick any track below to jump right in. Every module includes an everyday analogy alongside technical depth.',
      hi: 'नीचे से कोई भी मार्ग चुनें। हर मॉड्यूल में सरल उदाहरण के साथ तकनीकी जानकारी भी है।',
    },
    startTrack: { en: 'Start Track', hi: 'मार्ग शुरू करें' },
    lessonsUnit: { en: 'lessons', hi: 'पाठ' },
    modulesUnit: { en: 'modules', hi: 'मॉड्यूल' },
    footerCredit: {
      en: 'Built by Ayush Trivedi · Free & Open Source (Apache-2.0)',
      hi: 'Ayush Trivedi द्वारा निर्मित · मुफ़्त और ओपन सोर्स (Apache-2.0)',
    },
    footerViewOnGithub: { en: 'View on GitHub', hi: 'GitHub पर देखें' },
  },
  sidebar: {
    curriculum: { en: 'Curriculum', hi: 'पाठ्यक्रम' },
    levelSpan: { en: 'Beginner → Advanced', hi: 'शुरुआती → उन्नत' },
    lessonsCount: { en: 'lessons', hi: 'पाठ' },
    courseProgress: { en: 'Course Progress', hi: 'कोर्स प्रगति' },
    resetProgress: { en: 'Reset Course Progress', hi: 'प्रगति रीसेट करें' },
  },
  learn: {
    backToOverview: { en: 'All Tracks', hi: 'सभी मार्ग' },
    hideSidebar: { en: 'Hide Sidebar', hi: 'सूची छिपाएँ' },
    showSidebar: { en: 'Show Curriculum', hi: 'पाठ्यक्रम दिखाएँ' },
    lessonOf: { en: 'Lesson', hi: 'पाठ' },
    of: { en: 'of', hi: '/' },
    min: { en: 'min', hi: 'मिनट' },
    share: { en: 'Share', hi: 'शेयर' },
    copied: { en: 'Copied', hi: 'कॉपी हुआ' },
    inspectOn: { en: 'Inspect Internals On:', hi: 'प्लेटफ़ॉर्म चुनें:' },
    simpleAnalogyLabel: { en: 'In Simple Words', hi: 'आसान भाषा में' },
    showAnalogy: { en: 'Show Simple Analogy', hi: 'आसान उदाहरण देखें' },
    hideAnalogy: { en: 'Hide Simple Analogy', hi: 'उदाहरण छिपाएँ' },
    inThisLesson: { en: 'In this lesson', hi: 'इस पाठ के चरण' },
    step: { en: 'Step', hi: 'चरण' },
    keyIdea: { en: 'Key Idea', hi: 'मुख्य बात' },
    whatChanged: { en: 'What Changed', hi: 'क्या बदला' },
    internalsNote: { en: 'Internals Note', hi: 'आंतरिक विवरण' },
    youWillLearn: { en: 'You’ll learn', hi: 'आप क्या सीखेंगे' },
    back: { en: 'Back', hi: 'पीछे' },
    next: { en: 'Next', hi: 'आगे' },
    nextLesson: { en: 'Next Lesson', hi: 'अगला पाठ' },
    courseCompleted: { en: 'Course Completed', hi: 'कोर्स पूर्ण हुआ' },
    shortcutsHint: {
      en: '← → step · R replay · Space pause',
      hi: '← → चरण · R रीप्ले · Space रोकें',
    },
    copy: { en: 'Copy', hi: 'कॉपी' },
    autoPlay: { en: 'Auto-Play', hi: 'ऑटो-प्ले' },
    playing: { en: 'Playing', hi: 'चल रहा है' },
    replay: { en: 'Replay', hi: 'रीप्ले' },
    pause: { en: 'Pause', hi: 'रोकें' },
    resume: { en: 'Resume', hi: 'जारी रखें' },
    autoFit: { en: 'Auto', hi: 'ऑटो' },
    fullDiagram: { en: 'Interactive Isometric Architecture Diagram', hi: 'इंटरैक्टिव आइसोमेट्रिक आर्किटेक्चर चित्र' },
    close: { en: 'Close', hi: 'बंद करें' },
    proseFallbackNote: {
      en: 'Detailed technical explanation shown in English.',
      hi: 'विस्तृत तकनीकी व्याख्या अंग्रेज़ी में दिखाई गई है।',
    },
  },
  compare: {
    kicker: { en: 'Architecture Comparator · 8 Engines & Distributions', hi: 'आर्किटेक्चर तुलना · 8 इंजन और डिस्ट्रो' },
    title: { en: 'Compare Container Runtimes & Kubernetes Distros', hi: 'कंटेनर रनटाइम और कुबरनेटीस डिस्ट्रो की तुलना करें' },
    subtitle: {
      en: 'Inspect how Docker, Podman, containerd, Kubernetes, K3s, kind, AWS EKS, and Azure AKS differ layer by layer — and trace a live workload execution side by side.',
      hi: 'देखें कि Docker, Podman, containerd, Kubernetes, K3s, kind, AWS EKS और Azure AKS परत-दर-परत कैसे अलग हैं — और लाइव वर्कलोड ट्रेस करें।',
    },
    traceFlow: { en: 'Trace Workload Flow', hi: 'वर्कलोड ट्रेस चलाएँ' },
    tracing: { en: 'Tracing Execution…', hi: 'ट्रेस चल रहा है…' },
    reset: { en: 'Reset', hi: 'रीसेट' },
    openInLab: { en: 'Open in Lab', hi: 'लैब में खोलें' },
    leftLabel: { en: 'Left:', hi: 'बायाँ:' },
    rightLabel: { en: 'Right:', hi: 'दायाँ:' },
    stackHeading: { en: 'Internal Execution Stack', hi: 'आंतरिक निष्पादन परतें' },
    totalTrace: { en: 'Total Trace:', hi: 'कुल समय:' },
    matrixHeading: { en: 'Internals Matrix:', hi: 'आंतरिक तुलना तालिका:' },
    dimension: { en: 'Dimension', hi: 'पहलू' },
    containerEngine: { en: 'Container Engine', hi: 'कंटेनर इंजन' },
    k8sDistro: { en: 'Kubernetes Distribution', hi: 'कुबरनेटीस वितरण' },
    activePrefix: { en: 'Active:', hi: 'सक्रिय:' },
    dimensions: {
      controlPlane: { en: 'Control Plane / Engine', hi: 'कंट्रोल प्लेन / इंजन' },
      backingStore: { en: 'Backing State / Storage', hi: 'स्टेट और स्टोरेज' },
      runtime: { en: 'OCI Container Runtime', hi: 'OCI कंटेनर रनटाइम' },
      networking: { en: 'Networking & CNI', hi: 'नेटवर्किंग और CNI' },
      memory: { en: 'Memory Footprint', hi: 'मेमोरी उपयोग' },
      security: { en: 'Security Model', hi: 'सुरक्षा मॉडल' },
      bestFor: { en: 'Best Suited For', hi: 'किसके लिए उपयुक्त' },
      tradeoffs: { en: 'Key Tradeoffs', hi: 'मुख्य सीमाएँ' },
    },
  },
  lab: {
    clusterTab: { en: 'Cluster Lab', hi: 'क्लस्टर लैब' },
    lbTab: { en: 'Load Balancer', hi: 'लोड बैलेंसर' },
    yamlTab: { en: 'YAML Studio', hi: 'YAML स्टूडियो' },
    challengesTab: { en: 'Challenges', hi: 'चुनौतियाँ' },
    kickerCluster: { en: 'Interactive Reconciliation & Self-Healing Simulator', hi: 'इंटरैक्टिव सेल्फ-हीलिंग और क्लस्टर सिमुलेटर' },
    kickerLb: { en: 'Interactive L4/L7 Traffic Routing & Failover Simulator', hi: 'इंटरैक्टिव L4/L7 ट्रैफ़िक रूटिंग और फेलओवर सिमुलेटर' },
    kickerYaml: { en: 'Editable Kubernetes YAML & Control-Plane Trace', hi: 'संपादन योग्य Kubernetes YAML और कंट्रोल-प्लेन ट्रेस' },
    kickerChallenges: { en: 'Guided Hands-On CKA / CKS Missions with Live Checks', hi: 'लाइव जांच के साथ CKA / CKS अभ्यास मिशन' },
    titleCluster: { en: 'Live Cluster Orchestration Lab', hi: 'लाइव क्लस्टर ऑर्केस्ट्रेशन लैब' },
    titleLb: { en: 'Live Load Balancer Lab', hi: 'लाइव लोड बैलेंसर लैब' },
    titleYaml: { en: 'Kubernetes YAML Studio', hi: 'Kubernetes YAML स्टूडियो' },
    titleChallenges: { en: 'Fix the Broken Cluster & YAML Challenges', hi: 'टूटे हुए क्लस्टर व YAML चुनौतियाँ' },
    subtitleCluster: {
      en: 'Scale replicas, inject Pod OOMKills, cordon/fail nodes, or trigger rolling updates — and watch the control plane reconcile live with zero downtime.',
      hi: 'पॉड स्केल करें, OOMKill त्रुटि डालें, नोड बंद करें या ज़ीरो-डाउनटाइम रोलिंग अपडेट चलाएँ — और कंट्रोल प्लेन को खुद ठीक करते देखें।',
    },
    subtitleLb: {
      en: 'Switch algorithms, send burst traffic, adjust weights, or knock out a backend server to watch real-time routing and failover.',
      hi: 'रूटिंग एल्गोरिदम बदलें, ट्रैफ़िक भेजें, वज़न बदलें या कोई सर्वर बंद करके लाइव फेलओवर देखें।',
    },
    subtitleYaml: {
      en: 'Edit any Kubernetes or Helm YAML manifest, inspect before/after diffs, and watch kube-apiserver, etcd, controllers, scheduler, and kubelet react line by line.',
      hi: 'कोई भी Kubernetes या Helm YAML संपादित करें, बदलाव का diff देखें और API सर्वर, etcd व कंट्रोलर को लाइव काम करते देखें।',
    },
    subtitleChallenges: {
      en: 'Diagnose broken Kubernetes manifests and live cluster incidents with instant pass/fail validation against live state.',
      hi: 'लाइव जांच के साथ टूटे हुए Kubernetes मैनिफ़ेस्ट और क्लस्टर समस्याओं को ठीक करने का अभ्यास करें।',
    },
    yamlRunTrace: { en: 'Run Trace', hi: 'ट्रेस चलाएँ' },
    yamlPause: { en: 'Pause', hi: 'रोकें' },
    yamlEdit: { en: 'Edit YAML', hi: 'YAML बदलें' },
    yamlApplyEdit: { en: 'Run Edited YAML', hi: 'बदलाव चलाएँ' },
    yamlTypeLabel: { en: 'YAML Kind', hi: 'YAML प्रकार' },
    yamlEditHint: { en: 'Edit or paste ANY Kubernetes/Helm YAML (single or --- multi-doc)', hi: 'कोई भी Kubernetes/Helm YAML (एक या --- मल्टी-डॉक) पेस्ट या संपादित करें' },
    yamlInternalCall: { en: 'Control Plane Call', hi: 'आंतरिक API कॉल' },
    yamlCommandsGroup: { en: 'Commands', hi: 'कमांड्स' },
    yamlTemplatesGroup: { en: 'All YAML Kinds', hi: 'सभी YAML प्रकार' },
  },
  trace: {
    edit: { en: 'Edit', hi: 'बदलें' },
    doneEdit: { en: 'Preview', hi: 'देखें' },
    diffTab: { en: 'Diff', hi: 'Diff' },
    expand: { en: 'Expand code', hi: 'बड़ा करें' },
    run: { en: 'Run', hi: 'चलाएँ' },
    stop: { en: 'Stop', hi: 'रोकें' },
    eventMonitor: { en: 'Event Monitor', hi: 'इवेंट मॉनिटर' },
    running: { en: 'Running', hi: 'चालू है' },
    logs: { en: 'events', hi: 'लॉग' },
    compact: { en: 'Compact', hi: 'छोटा' },
    taller: { en: 'Taller', hi: 'बड़ा' },
    componentsTab: { en: 'Live State', hi: 'लाइव स्थिति' },
    objectivesTab: { en: 'You’ll learn', hi: 'आप क्या सीखेंगे' },
    scrollEarlier: { en: 'Show earlier steps', hi: 'पिछले चरण' },
    scrollLater: { en: 'Show later steps', hi: 'अगले चरण' },
    openYamlWorkbench: { en: 'Open in YAML Studio', hi: 'YAML स्टूडियो में खोलें' },
    diffBefore: { en: 'Before', hi: 'पहले' },
    diffAfter: { en: 'After', hi: 'बाद में' },
    diffNoChanges: { en: 'No changes compared to baseline.', hi: 'आधार स्थिति से कोई अंतर नहीं।' },
  },
  cheatsheets: {
    kicker: { en: 'Field Reference & Internals Mastery Check', hi: 'त्वरित कमांड गाइड और अभ्यास परीक्षा' },
    title: { en: 'Cheatsheets & Scenario Practice', hi: 'चीटशीट और परिदृश्य अभ्यास' },
    subtitle: {
      en: 'Production CLI recipes for Linux, Networking, Load Balancing, Docker, Podman, kubectl, K3s, kind, EKS, and AKS — paired with hands-on internals checks.',
      hi: 'लिनक्स, नेटवर्किंग, लोड बैलेंसिंग, Docker, Podman, kubectl और क्लाउड के ज़रूरी कमांड्स और अभ्यास प्रश्न।',
    },
    all: { en: 'All', hi: 'सभी' },
    copy: { en: 'Copy', hi: 'कॉपी' },
    copied: { en: 'Copied', hi: 'कॉपी हुआ' },
    note: { en: 'Note:', hi: 'नोट:' },
    practiceTitle: { en: 'Internals Scenario Practice', hi: 'प्रैक्टिस प्रश्नोत्तरी' },
    score: { en: 'Score:', hi: 'स्कोर:' },
    answered: { en: 'answered', hi: 'उत्तर दिए' },
    resetQuiz: { en: 'Reset Quiz', hi: 'क्विज़ रीसेट करें' },
    question: { en: 'Question', hi: 'प्रश्न' },
    confirmed: { en: '✓ Confirmed: ', hi: '✓ सही उत्तर: ' },
    why: { en: 'Why: ', hi: 'व्याख्या: ' },
  },
  search: {
    placeholder: {
      en: 'Search etcd, cgroups, Podman, K3s, kind, EKS, OOMKilled…',
      hi: 'खोजें: etcd, cgroups, Podman, K3s, kind, EKS, OOMKilled…',
    },
    empty: {
      en: 'No matching lessons, platforms, or commands found.',
      hi: 'कोई मेल खाता हुआ पाठ, प्लेटफ़ॉर्म या कमांड नहीं मिला।',
    },
    kinds: {
      lesson: { en: 'lesson', hi: 'पाठ' },
      step: { en: 'step', hi: 'चरण' },
      platform: { en: 'platform', hi: 'प्लेटफ़ॉर्म' },
      command: { en: 'command', hi: 'कमांड' },
    },
  },
  doodle: {
    badge: { en: 'Interactive Harbor Doodle', hi: 'इंटरैक्टिव हार्बर डूडल' },
    towerLabel: { en: 'Control Tower', hi: 'कंट्रोल टावर' },
    dockA: { en: 'Dock A', hi: 'डॉक A' },
    dockB: { en: 'Dock B', hi: 'डॉक B' },
    sendTraffic: { en: 'Send Traffic', hi: 'ट्रैफ़िक भेजें' },
    addApp: { en: '+1 App', hi: '+1 ऐप' },
    crashOne: { en: 'Crash!', hi: 'क्रैश!' },
    reset: { en: 'Reset', hi: 'रीसेट' },
    statusReady: { en: 'All containers running smoothly', hi: 'सभी कंटेनर स्वस्थ चल रहे हैं' },
    statusTraffic: { en: 'Routing visitor packet to healthy dock', hi: 'यातायात स्वस्थ डॉक पर भेजा गया' },
    statusScaled: { en: 'Crane lowered a new app replica', hi: 'क्रेन ने नया ऐप कंटेनर उतारा' },
    statusCrash: { en: 'Container crashed! Control Tower auto-healing…', hi: 'कंटेनर बंद! कंट्रोल टावर ठीक कर रहा है…' },
    statusHealed: { en: 'Self-healed! Backup container online', hi: 'खुद ठीक हो गया! नया कंटेनर चालू' },
    requestsServed: { en: 'Served', hi: 'सफल' },
  },
  preloader: {
    booting: { en: 'Warming orchestrator harbor…', hi: 'सिस्टम तैयार हो रहा है…' },
    ready: { en: 'Harbor online', hi: 'तैयार' },
    skip: { en: 'Skip', hi: 'छोड़ें' },
  },
} as const;
