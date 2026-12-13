/*
 * ─────────────────────────────────────────────────────────────
 *  EVERYTHING ON THE SITE COMES FROM THIS FILE.
 *  Edit text, links and projects here, save, and refresh.
 *  See README.md for how to add a project or swap a screenshot.
 * ─────────────────────────────────────────────────────────────
 */

export const site = {
  name: { first: 'Dennis', last: 'Johnson' },
  role: 'Software Engineer — Flutter',

  // The first screen: a greeting, a headline, a short lead, a few personal notes, and quick facts.
  greeting: 'Hi, I’m Dennis.',
  headline: 'I build the apps 20M+ people carry every day.',
  lead: 'Software engineer at AllEvents. I turn loosely defined ideas into Flutter apps people enjoy and come back to, from architecture and native plugins to every store release.',
  notes: ['Experience First Builder award, 2026', 'Open-source author on pub.dev', 'From Kerala, building in Ahmedabad'],
  facts: [
    { value: '20M+', label: 'people use my apps' },
    { value: '99.9%', label: 'crash-free sessions' },
    { value: '3.5+', label: 'years shipping Flutter' },
  ],
  // Used in the page description.
  intro: 'Software engineer building the AllEvents iOS & Android apps, used by 20M+ people in 40,000+ cities.',
  cta: { label: 'Let’s talk', href: '#contact' },

  location: 'Ahmedabad, India',
  email: 'dennisjohnson.dev@gmail.com',
  phone: { label: '+91 75580 22365', href: 'tel:+917558022365' },
  whatsapp: 'https://wa.me/917558022365',

  // label: small caps on the left · value: what is shown · href: where it goes
  links: [
    { label: 'LinkedIn', value: 'dennis-johnson-software-engineer', href: 'https://www.linkedin.com/in/dennis-johnson-software-engineer' },
    { label: 'GitHub', value: 'DennisJohnsonDev', href: 'https://github.com/DennisJohnsonDev' },
    { label: 'pub.dev', value: 'animated_theme_switcher_plus', href: 'https://pub.dev/packages/animated_theme_switcher_plus' },
    { label: 'Résumé', value: 'Download PDF', href: 'assets/Dennis_Johnson_Resume.pdf' },
  ],

  // Heading the camera flies through before the featured projects.
  featuredLabel: ['Selected', 'work'],

  /*
   * PROJECTS — twelve is ideal for the spiral, but any number works.
   *  featured: true  puts a project in the 3D fly-through (five works best)
   *  shape:  'wide' (4:3) or 'square'
   *  cover:  how the cover is drawn —
   *          { layout: 'phones', shots: [...] }  screenshots in phone frames (1–3)
   *          { layout: 'panels', shots: [...] }  store panels as printed cards (1–3)
   *          { layout: 'theme' } / { layout: 'share' }  drawn illustrations
   *          accent: 'yellow' | 'cobalt' | 'none', object: an image laid on the paper
   *  shots:  screenshots shown in the project window (assets/shots/…), each 'name'
   *          or ['name', 'caption']
   */
  projects: [
    {
      id: 'allevents',
      featured: true,
      group: 'AllEvents',
      name: 'AllEvents',
      type: 'Consumer app · iOS & Android',
      year: '2025 — Now',
      shape: 'wide',
      role: 'Software Engineer — Flutter',
      summary: 'A global event-discovery app used by 20M+ people across 40,000+ cities. I own its mobile architecture and ship features end to end.',
      points: [
        'Own the app’s architecture: Riverpod state, reusable core patterns, server-driven UI and feature flags. Led a ground-up revamp and mentor the team through code reviews.',
        'Shipped Plan with Friends, Moments (photo & video stories), voice search, iOS Live Activities and deep linking.',
        'Built location-based discovery on Google Maps: live geolocation, reverse geocoding and a nearby-events map.',
        'Kept sessions 99.9% crash-free while tuning cold start, memory, image caching and animation smoothness for low-end devices.',
      ],
      stack: ['Flutter', 'Dart', 'Riverpod', 'Kotlin', 'Swift', 'Firebase', 'Google Maps', 'CleverTap'],
      links: [
        { label: 'App Store', href: 'https://apps.apple.com/in/app/allevents-discover-events/id488116646' },
        { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.amitech.allevents' },
      ],
      cover: { layout: 'phones', shots: ['ae-foryou', 'ae-home', 'ae-detail'], accent: 'cobalt' },
      shots: [
        ['ae-home', 'Home, dressed for the season'],
        ['xmas-spotlight', 'Christmas Spotlight, the festival grid'],
        ['xmas-map-intro', 'Opening the Christmas map'],
        ['xmas-map', 'Santa’s sleigh over the map'],
        ['xmas-map-filters', 'Map pins and festive categories'],
        ['xmas-category', 'The Christmas category page'],
        ['xmas-lights', 'Lights, a festive category'],
        ['xmas-feed', 'The Christmas tab in the feed'],
        ['ae-foryou', 'For You, from what you interact with'],
        ['ae-thingstodo', 'Things to Do'],
        ['ae-search', 'Search'],
        ['ae-detail', 'An event page'],
        ['ae-pass', 'A ticket in AE Pass'],
        ['ae-profile', 'Profile and Moments'],
        ['xmas-end', 'The end of the feed'],
      ],
    },
    {
      id: 'organizer',
      featured: true,
      group: 'AllEvents',
      name: 'AllEvents Organizer',
      type: 'Organizer app · iOS & Android',
      year: '2025 — Now',
      shape: 'wide',
      role: 'Software Engineer — Flutter',
      summary: 'The app event organizers use to create and manage events: registrations, ticket scanning and live sales insights.',
      points: [
        'Own the architecture alongside the discovery app, including the ground-up revamp of both.',
        'Write native plugins through platform channels in Kotlin and Swift, including bulk messaging.',
        'Run the CI/CD pipeline with Codemagic and GitLab and own every App Store and Play Store release.',
      ],
      stack: ['Flutter', 'Riverpod', 'Platform channels', 'Codemagic', 'GitLab CI'],
      links: [
        { label: 'App Store', href: 'https://apps.apple.com/in/app/event-manager-allevents-in/id1166898647' },
        { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.amitech.alleventsorg' },
      ],
      cover: { layout: 'panels', shots: ['org-2', 'org-3', 'org-5'], accent: 'yellow' },
      shots: ['org-1', 'org-2', 'org-3', 'org-5'],
      note: 'Screens from the App Store listing.',
    },
    {
      id: 'aepass',
      group: 'AllEvents',
      name: 'AE Pass',
      type: 'Offline ticket wallet · AllEvents',
      year: '2026',
      shape: 'square',
      role: 'Software Engineer — Flutter',
      summary: 'A ticket wallet that works without a network: QR tickets sync on their own and open instantly at the door.',
      points: [
        'Built on an offline-first data layer with Hive, so screens load instantly on slow networks.',
        'Auto-synced QR tickets, tamper-resistant time checks and screenshot protection.',
      ],
      stack: ['Flutter', 'Hive', 'Offline-first', 'Riverpod'],
      links: [],
      cover: { layout: 'phones', shots: ['ae-pass'], accent: 'yellow' },
      shots: [['ae-pass', 'A booked ticket, ready offline']],
      note: 'Ticket QR code and booking ID blurred.',
    },
    {
      id: 'festive',
      group: 'AllEvents',
      name: 'Festive Season',
      type: 'Seasonal experience · AllEvents',
      year: '2026',
      shape: 'wide',
      role: 'Software Engineer — Flutter',
      summary: 'An app for going out should feel a little excited about the season too. A festive layer woven through AllEvents, full of playful details that respond as you explore, from finding an event to booking it.',
      points: [
        'A seasonal home: a ’Tis the Season header, a Santa-hat app mark and snow that settles on buttons and tabs. Tap the Events / Things to Do toggle and a puff of snow falls off it.',
        'Christmas Spotlight, a festival grid of curated collections such as Christmas Markets, with a festive Map button.',
        'A Christmas map: Santa’s sleigh flies across the city while event pins ripple in from the centre, merge into group pins when crowded and regroup as you zoom.',
        'Festive category pages (Markets, Lights, Breakfast with Santa, Carols) with an “Added to list” toast drawn in the festival’s colours.',
        'The end of the feed turns into a snowy scene with a Christmas tree, and a Christmas app icon can be switched on from the dashboard.',
      ],
      stack: ['Flutter', 'Animations', 'Google Maps', 'Server-driven UI'],
      links: [],
      cover: { layout: 'phones', shots: ['xmas-spotlight', 'xmas-map', 'xmas-lights'], accent: 'none', object: 'ae-logo-xmas' },
      shots: [
        ['xmas-home', 'The home header'],
        ['xmas-spotlight', 'Christmas Spotlight'],
        ['xmas-map-intro', 'Opening the Christmas map'],
        ['xmas-map', 'Santa’s sleigh over New York'],
        ['xmas-map-filters', 'Pins and festive categories'],
        ['xmas-category', 'Christmas in New York'],
        ['xmas-lights', 'The Lights category'],
        ['xmas-feed', 'The Christmas tab in the feed'],
        ['xmas-end', 'The end of the feed'],
      ],
    },
    {
      id: 'thingstodo',
      group: 'AllEvents',
      name: 'Things to Do',
      type: 'Feature · AllEvents',
      year: '2026',
      shape: 'wide',
      role: 'Software Engineer — Flutter',
      summary: 'A second way to explore a city beside events: top-rated places, food experiences, activities and curated collections.',
      points: [
        'One of the engagement features I shipped, alongside Plan with Friends and Moments.',
        'Ranked activities with ratings, category rails and city collections.',
      ],
      stack: ['Flutter', 'Riverpod', 'Server-driven UI'],
      links: [],
      cover: { layout: 'phones', shots: ['ae-thingstodo', 'ae-food'], accent: 'yellow' },
      shots: [['ae-thingstodo', 'Top activities in New York'], ['ae-food', 'Food Experiences']],
    },
    {
      id: 'workzora',
      featured: true,
      group: 'Independent',
      name: 'WorkZora',
      type: 'Solo product · Flutter + NestJS',
      year: '2026',
      shape: 'wide',
      role: 'Designer & engineer (solo)',
      summary: 'A team reporting app: build forms with photo entries, share them by invite link and export every submission to Excel or PDF. Designed and shipped solo, app and backend.',
      points: [
        'Flutter app with Riverpod, go_router and a feature-first architecture. Completed Play Store closed testing.',
        'NestJS / TypeScript REST API on PostgreSQL (Prisma) with Firebase Auth, role-based access, cursor pagination, rate limiting and Sentry.',
        'Docker on Google Cloud Run; GitHub Actions tests every push, auto-deploys staging and promotes to production. Photos go to Cloudflare R2 through signed URLs.',
        'Migrated live tester data from Firestore to PostgreSQL with dry-run and read-back verification, and covered the app and API with 450+ automated tests.',
      ],
      stack: ['Flutter', 'Riverpod', 'NestJS', 'PostgreSQL', 'Prisma', 'Docker', 'Cloud Run', 'GitHub Actions'],
      links: [],
      cover: { layout: 'phones', shots: ['wz-forms', 'wz-form'], accent: 'cobalt', object: 'wz-icon' },
      shots: [
        ['wz-welcome', 'Welcome'],
        ['wz-forms', 'Forms, grouped by team space'],
        ['wz-form', 'A form: submissions, activity and PDF layout'],
        ['wz-fill', 'Filling in an entry'],
      ],
      note: 'In Play Store closed testing.',
    },
    {
      id: 'wellnest',
      featured: true,
      group: 'Independent',
      name: 'Wellnest',
      type: 'Product prototype · Flutter',
      year: '2026',
      shape: 'wide',
      role: 'Design & engineering',
      summary: 'An all-in-one workspace for healthcare professionals in the UAE: licence renewal, continuing medical education, publications and clinical news. A high-fidelity prototype about identity, motion and interaction.',
      points: [
        '“Emerald Matrix” identity: hexagonal grid, scanlines, glyph rain and gold-leaf detail.',
        'A holographic licence card you drag to tilt and tap to flip to a verification QR.',
        'A four-step renewal flow with a live compliance scan and hold-to-pay. All data is local sample content.',
      ],
      stack: ['Flutter', 'Custom painting', 'Motion design'],
      links: [{ label: 'GitHub', href: 'https://github.com/DennisJohnsonDev/Wellnest' }],
      cover: { layout: 'phones', shots: ['wn-onboarding', 'wn-home', 'wn-licence'], accent: 'yellow' },
      shots: ['wn-splash', 'wn-onboarding', 'wn-home', 'wn-licence'],
    },
    {
      id: 'themeswitcher',
      featured: true,
      group: 'Open source',
      name: 'Theme Switcher+',
      type: 'Open-source package · pub.dev',
      year: '2026',
      shape: 'square',
      role: 'Author',
      summary: 'animated_theme_switcher_plus: animated theme switching for Flutter, with feathered circle and box reveals that expand from any tap position, played forward or in reverse.',
      points: [
        'Published on pub.dev and open source on GitHub.',
        'Drop-in: wrap the app, wrap the switching area, call changeTheme().',
      ],
      stack: ['Dart', 'Flutter', 'Custom painting', 'Animations'],
      links: [
        { label: 'pub.dev', href: 'https://pub.dev/packages/animated_theme_switcher_plus' },
        { label: 'GitHub', href: 'https://github.com/DennisJohnsonDev/animated_theme_switcher_plus' },
      ],
      cover: { layout: 'theme', accent: 'yellow' },
      shots: [],
    },
    {
      id: 'storyshare',
      group: 'Open source',
      name: 'Story Share+',
      type: 'Flutter plugin · Kotlin & Swift',
      year: '2026',
      shape: 'square',
      role: 'Author',
      summary: 'social_story_share_plus: share images to Instagram Stories, Facebook Stories and WhatsApp Status, send text to Instagram Direct and save to the gallery, from one Flutter API.',
      points: [
        'Native code on both platforms through platform channels: Kotlin on Android, Swift on iOS.',
        'Brings its own FileProvider and package-visibility queries, so Android needs no setup. Supports the UIScene lifecycle on iOS.',
        'Grew out of the story-sharing work in the AllEvents app.',
      ],
      stack: ['Dart', 'Kotlin', 'Swift', 'Platform channels'],
      links: [{ label: 'GitHub', href: 'https://github.com/DennisJohnsonDev/social_story_share_plus' }],
      cover: { layout: 'share', accent: 'cobalt' },
      shots: [],
    },
    {
      id: 'coursepilot',
      group: 'Independent',
      name: 'Course Pilot',
      type: 'Learning app · Offline-first',
      year: '2026',
      shape: 'square',
      role: 'Engineer',
      summary: 'A Flutter learning companion: sign in, browse your courses, open one and complete lessons, online or offline.',
      points: [
        'Feature-first architecture where one repository decides between network and cache and turns every error into a typed failure.',
        'Riverpod AsyncNotifiers with exhaustive loading, data, empty and error states; lesson completion is optimistic and rolls back on failure.',
        'Every successful fetch is cached in Hive, so the last course list opens offline.',
      ],
      stack: ['Flutter', 'Riverpod', 'go_router', 'Dio', 'Hive'],
      links: [{ label: 'GitHub', href: 'https://github.com/DennisJohnsonDev/Course-Pilot---Learning-Dashboard' }],
      cover: { layout: 'phones', shots: ['cp-courses', 'cp-detail'], accent: 'cobalt' },
      shots: ['cp-courses', 'cp-detail'],
    },
    {
      id: 'wulflex',
      group: 'Independent',
      name: 'Wulflex',
      type: 'E-commerce · shop & admin apps',
      year: '2024 — 25',
      shape: 'wide',
      role: 'Engineer (solo)',
      summary: 'A gym e-commerce platform: a shopping app and an admin app, built with Clean Architecture and Bloc on Firebase.',
      points: [
        'Real-time sync between the shop and admin apps, with push notifications for orders, chats and product updates.',
        'Razorpay payments with several payment options plus cash on delivery.',
        'An admin analytics dashboard with charts for sales, orders and engagement.',
      ],
      stack: ['Flutter', 'Bloc', 'Firebase', 'FCM', 'Razorpay'],
      links: [
        { label: 'Shop app', href: 'https://www.amazon.com/dp/B0DT47LW78' },
        { label: 'Admin app', href: 'https://www.amazon.com/dp/B0DT1JDCT8' },
        { label: 'GitHub', href: 'https://github.com/DennisJohnsonDev/Wulflex_E-commerce_App' },
      ],
      cover: { layout: 'panels', shots: ['wulflex-1', 'wulflex-5', 'wulflex-admin-3'], accent: 'none' },
      shots: ['wulflex-1', 'wulflex-2', 'wulflex-5', 'wulflex-admin-2', 'wulflex-admin-3', 'wulflex-admin-4'],
    },
    {
      id: 'scribe',
      group: 'Independent',
      name: 'Scribe',
      type: 'Task planner · first app',
      year: '2024',
      shape: 'wide',
      role: 'Engineer (solo)',
      summary: 'My first Flutter app: tasks, notes, to-dos and events in one place, with reminders and fast on-device storage.',
      points: [
        'Task creation, categories and event scheduling in Flutter and Dart.',
        'Awesome Notifications for reminders and Hive for on-device storage.',
      ],
      stack: ['Flutter', 'Dart', 'Hive'],
      links: [
        { label: 'Amazon Appstore', href: 'https://www.amazon.com/dp/B0D5DL13Y3' },
        { label: 'GitHub', href: 'https://github.com/DennisJohnsonDev/Scribe-Task_Planner_App' },
      ],
      cover: { layout: 'panels', shots: ['scribe-1', 'scribe-5', 'scribe-2'], accent: 'none' },
      shots: ['scribe-1', 'scribe-2', 'scribe-5'],
    },
  ],

  // The dark room: six crafts.
  crafts: [
    { name: 'Flutter apps', line: 'iOS and Android from one codebase, owned end to end.' },
    { name: 'Architecture', line: 'Riverpod, Clean Architecture, server-driven UI, feature flags.' },
    { name: 'Native plugins', line: 'Kotlin and Swift through platform channels.' },
    { name: 'Performance', line: 'Cold start, memory, image caching. 99.9% crash-free.' },
    { name: 'Releases', line: 'Codemagic, GitHub Actions and GitLab CI to both stores.' },
    { name: 'Backends', line: 'NestJS, PostgreSQL, Prisma, Docker, Cloud Run.' },
  ],

  // The line the page zooms through before Contact. The letter in [ ] is the one it dives into.
  held: ['Made to', 'be he[l]d.'],

  about: {
    title: 'Where engineering, design and product meet.',
    lead: 'I build the apps people carry around all day.',
    paragraphs: [
      'I’m a software engineer building AllEvents, a global event-discovery platform serving 20M+ people across 40,000+ cities. I own the mobile experience end to end — architecture, development, performance and releases — working mostly in Flutter and Dart.',
      'My work sits where engineering, design and product meet. I use analytics to see where people find value or get stuck, then turn that into thoughtful interactions, smoother experiences and improvements that support growth.',
      'I enjoy the calls that connect those disciplines: what to build, how it should feel and how to ship it reliably — and I stay involved after release to see what actually worked. At the core, I like turning loosely defined ideas into products people enjoy and come back to.',
    ],
    photo: { src: 'assets/img/dennis.webp', alt: 'Dennis Johnson holding the Experience First Builder award' },
    // The print at the heart of the hero spiral (a head-and-shoulders crop; the award photo stays here in About).
    heroPhoto: 'assets/img/dennis-hero.webp',
    award: { title: 'Experience First Builder', detail: 'Award from the AllEvents team at the company’s 15th anniversary, 2026.' },
    stats: [
      { value: '20M+', label: 'people use the apps I build' },
      { value: '40,000+', label: 'cities' },
      { value: '99.9%', label: 'crash-free sessions' },
      { value: '3.5+', label: 'years shipping Flutter' },
    ],
    experience: [
      {
        when: 'Apr 2025 — Now', what: 'Software Engineer — Mobile (Flutter)', where: 'AllEvents · Ahmedabad, on-site',
        points: [
          'Own the architecture of the Event Discovery and Organizer apps and led a ground-up revamp of both.',
          'Built Flutter plugins in Kotlin and Swift: story sharing, an open-source theme switcher, bulk messaging.',
          'Shipped Plan with Friends, Things to Do, Moments, voice search, iOS Live Activities and AE Pass.',
          'Keep sessions 99.9% crash-free and own the CI/CD pipeline and every store release.',
          'Received the Experience First Builder award, 2026.',
        ],
      },
      {
        when: 'Oct 2023 — Apr 2025', what: 'Flutter Developer (apprenticeship)', where: 'Brototype · Kozhikode',
        points: [
          'Built and published Wulflex (shop + admin apps) and Scribe to the Amazon Appstore.',
          'Learned clean architecture, Bloc, Provider, GetX, Firebase and REST through shipped projects.',
        ],
      },
      { when: '2020 — 2023', what: 'Bachelor of Computer Applications', where: 'Srinivas University · Mangaluru', points: [] },
    ],
    toolbox: [
      { group: 'Languages', items: 'Dart, Kotlin, Swift, TypeScript, C' },
      { group: 'Flutter', items: 'Platform channels, native plugins, animations, Lottie' },
      { group: 'State & navigation', items: 'Riverpod, Bloc, Provider, GetX, go_router, deep linking' },
      { group: 'Architecture', items: 'Clean Architecture, MVVM, feature-first, modular, server-driven UI' },
      { group: 'Data', items: 'Hive, SQFlite, Firebase, Dio, REST, offline-first' },
      { group: 'Backend & cloud', items: 'Node.js, NestJS, PostgreSQL, Prisma, Docker, Cloud Run' },
      { group: 'Release', items: 'Codemagic, GitHub Actions, GitLab CI, App Store Connect, Play Console' },
      { group: 'Monitoring', items: 'Crashlytics, Sentry, Firebase Analytics, CleverTap, AppsFlyer, Clarity' },
    ],
  },

  close: {
    line: 'Have a product people should be able to hold? Let’s talk.',
    note: 'Based in Ahmedabad, India. Happy to talk about Flutter and mobile roles, products and collaborations.',
  },
};
