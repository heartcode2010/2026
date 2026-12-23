/**
 * Central editable content configuration for HEARTCODE 2026.
 * Update session titles, guest contributors, host biography, and contact links here
 * as additional event details are finalized.
 */

export const EVENT_INFO = {
  name: 'HEARTCODE 2026',
  theme: 'The Knowledge & Human Advancement Experience',
  tagline: 'Two Days. Nine Pillars. One Mission: Empowering a Generation.',
  host: 'Ambassador Heartcode',
  dateLabel: '29–30 December 2026',
  timeLabel: '8:00 PM – 11:00 PM WAT',
  formatLabel: 'Online · Live Video Meeting',
  admissionLabel: 'Free Registration',
  /** Event start in West Africa Time (UTC+1) */
  startIso: '2026-12-29T20:00:00+01:00',
  endIso: '2026-12-30T23:00:00+01:00',
  speakerApplicationUrl: 'https://tally.so/r/Ge0DBo',
  portraitSrc: '/assets/heartcode/ambassador-heartcode-portrait.png',
  emblemSrc: '/assets/heartcode/heartcode-emblem.png',
  /** Replace with verified official contact and social URLs before public launch */
  contact: {
    email: 'contact@example.com', // Editable placeholder
    emailDisplay: 'Add official contact email in src/data/eventContent.ts',
    isPlaceholderEmail: true,
    socials: [
      { label: 'LinkedIn', href: '#register', note: 'Update URL in eventContent.ts' },
      { label: 'Instagram', href: '#register', note: 'Update URL in eventContent.ts' },
      { label: 'X (Twitter)', href: '#register', note: 'Update URL in eventContent.ts' },
      { label: 'YouTube', href: '#register', note: 'Update URL in eventContent.ts' },
    ],
  },
} as const;

export interface Pillar {
  number: string;
  letter: string;
  title:
    | 'Human Development'
    | 'Education'
    | 'Artificial Intelligence'
    | 'Research & Critical Reasoning'
    | 'Technology'
    | 'Communication'
    | 'Opportunities & Entrepreneurship'
    | 'Digital Literacy'
    | 'Economic & Financial Literacy';
  description: string;
  accent: 'blue' | 'pink';
}

export const PILLARS: readonly Pillar[] = [
  {
    number: '01',
    letter: 'H',
    title: 'Human Development',
    description:
      'Building self-awareness, discipline, purpose, and resilience so personal growth keeps pace with rapidly changing academic and professional environments.',
    accent: 'blue',
  },
  {
    number: '02',
    letter: 'E',
    title: 'Education',
    description:
      'Rethinking how we learn beyond classrooms through structured self-education, intentional mentorship, and practical mastery that translates into real capability.',
    accent: 'blue',
  },
  {
    number: '03',
    letter: 'A',
    title: 'Artificial Intelligence',
    description:
      'Examining how modern AI tools reshape study, creativity, work, and decision-making—and how to engage them responsibly, critically, and productively.',
    accent: 'blue',
  },
  {
    number: '04',
    letter: 'R',
    title: 'Research & Critical Reasoning',
    description:
      'Strengthening inquiry skills, evidence evaluation, and logical thinking to navigate complex questions and avoid misinformation in an overloaded digital world.',
    accent: 'blue',
  },
  {
    number: '05',
    letter: 'T',
    title: 'Technology',
    description:
      'Understanding emerging digital platforms, software ecosystems, and technical problem-solving as essential infrastructure for modern careers and civic impact.',
    accent: 'pink',
  },
  {
    number: '06',
    letter: 'C',
    title: 'Communication',
    description:
      'Developing clarity in writing, speaking, storytelling, and active listening so thoughtful ideas can persuade, collaborate, and reach the audiences they deserve.',
    accent: 'pink',
  },
  {
    number: '07',
    letter: 'O',
    title: 'Opportunities & Entrepreneurship',
    description:
      'Identifying fellowships, grants, global programs, and venture-building paths—and positioning yourself with preparation, value creation, and initiative.',
    accent: 'pink',
  },
  {
    number: '08',
    letter: 'D',
    title: 'Digital Literacy',
    description:
      'Practicing safe, fluent, and ethical digital citizenship across productivity tools, online identity, information security, and collaborative remote workflows.',
    accent: 'pink',
  },
  {
    number: '09',
    letter: 'E',
    title: 'Economic & Financial Literacy',
    description:
      'Grounding ambition in sound money habits, personal budgeting, economic awareness, and sustainable wealth-building principles for long-term independence.',
    accent: 'pink',
  },
] as const;

export const WHAT_TO_EXPECT = [
  {
    index: '01',
    title: 'Expert conversations and interviews',
    description:
      'Guided dialogues exploring lived experience, hard-won lessons, and honest perspectives across disciplines.',
  },
  {
    index: '02',
    title: 'Practical knowledge sessions',
    description:
      'Action-oriented talks designed to leave attendees with concrete frameworks, habits, and tools they can apply immediately.',
  },
  {
    index: '03',
    title: 'Guest contributors',
    description:
      'Voices from practitioners, educators, and builders selected through the open Call for Speakers.',
  },
  {
    index: '04',
    title: 'Thought-provoking discussions',
    description:
      'Structured Q&A and open exchanges examining the questions that matter most to a rising generation.',
  },
  {
    index: '05',
    title: 'Real-world applications',
    description:
      'Clear connections between ideas and execution—from study and research workflows to career positioning and financial readiness.',
  },
  {
    index: '06',
    title: 'Collaboration and networking',
    description:
      'Meaningful live connection with peers and contributors who share a commitment to intellectual growth and advancement.',
  },
] as const;

export interface ScheduleSession {
  id: string;
  time: string;
  format: string;
  pillar: string;
  title: string;
  contributor: string;
  isPlaceholder: boolean;
}

export interface ScheduleDay {
  id: 'day1' | 'day2';
  label: string;
  date: string;
  window: string;
  focus: string;
  sessions: ScheduleSession[];
}

export const EVENT_SCHEDULE: readonly ScheduleDay[] = [
  {
    id: 'day1',
    label: 'Day 1',
    date: 'Tuesday, 29 December 2026',
    window: '8:00 PM – 11:00 PM WAT',
    focus: 'Foundations: Human Development, Education, AI & Reasoning',
    sessions: [
      {
        id: 'd1-s1',
        time: '8:00 – 8:20 PM',
        format: 'Opening Address',
        pillar: 'Human Development',
        title: 'Opening Remarks & Setting the Vision for HEARTCODE 2026',
        contributor: 'Ambassador Heartcode (Host)',
        isPlaceholder: false,
      },
      {
        id: 'd1-s2',
        time: '8:20 – 8:55 PM',
        format: 'Keynote Session',
        pillar: 'Human Development · Education',
        title: 'Session Title to Be Announced (Editable Placeholder)',
        contributor: 'Guest Contributor — To Be Confirmed',
        isPlaceholder: true,
      },
      {
        id: 'd1-s3',
        time: '8:55 – 9:30 PM',
        format: 'Practical Talk',
        pillar: 'Artificial Intelligence',
        title: 'Session Title to Be Announced (Editable Placeholder)',
        contributor: 'Guest Contributor — To Be Confirmed',
        isPlaceholder: true,
      },
      {
        id: 'd1-s4',
        time: '9:30 – 9:45 PM',
        format: 'Interlude & Q&A',
        pillar: 'All Pillars',
        title: 'Live Audience Reflections & Moderated Questions',
        contributor: 'Moderated by Ambassador Heartcode',
        isPlaceholder: false,
      },
      {
        id: 'd1-s5',
        time: '9:45 – 10:20 PM',
        format: 'Featured Conversation',
        pillar: 'Research & Critical Reasoning',
        title: 'Session Title to Be Announced (Editable Placeholder)',
        contributor: 'Guest Contributor — To Be Confirmed',
        isPlaceholder: true,
      },
      {
        id: 'd1-s6',
        time: '10:20 – 11:00 PM',
        format: 'Evening Synthesis',
        pillar: 'Technology',
        title: 'Panel Dialogue Placeholder & Day 1 Closing Takeaways',
        contributor: 'Contributors to Be Announced',
        isPlaceholder: true,
      },
    ],
  },
  {
    id: 'day2',
    label: 'Day 2',
    date: 'Wednesday, 30 December 2026',
    window: '8:00 PM – 11:00 PM WAT',
    focus: 'Execution: Communication, Opportunities, Digital & Financial Literacy',
    sessions: [
      {
        id: 'd2-s1',
        time: '8:00 – 8:15 PM',
        format: 'Recap & Welcome',
        pillar: 'All Pillars',
        title: 'Day 1 Synthesis & Day 2 Framing',
        contributor: 'Ambassador Heartcode (Host)',
        isPlaceholder: false,
      },
      {
        id: 'd2-s2',
        time: '8:15 – 8:50 PM',
        format: 'Practical Talk',
        pillar: 'Communication',
        title: 'Session Title to Be Announced (Editable Placeholder)',
        contributor: 'Guest Contributor — To Be Confirmed',
        isPlaceholder: true,
      },
      {
        id: 'd2-s3',
        time: '8:50 – 9:25 PM',
        format: 'Expert Interview',
        pillar: 'Opportunities & Entrepreneurship',
        title: 'Session Title to Be Announced (Editable Placeholder)',
        contributor: 'Guest Contributor — To Be Confirmed',
        isPlaceholder: true,
      },
      {
        id: 'd2-s4',
        time: '9:25 – 9:40 PM',
        format: 'Live Networking',
        pillar: 'Community',
        title: 'Participant Spotlight & Collaborative Prompts',
        contributor: 'Moderated by Ambassador Heartcode',
        isPlaceholder: false,
      },
      {
        id: 'd2-s5',
        time: '9:40 – 10:15 PM',
        format: 'Practical Session',
        pillar: 'Digital Literacy',
        title: 'Session Title to Be Announced (Editable Placeholder)',
        contributor: 'Guest Contributor — To Be Confirmed',
        isPlaceholder: true,
      },
      {
        id: 'd2-s6',
        time: '10:15 – 10:45 PM',
        format: 'Featured Session',
        pillar: 'Economic & Financial Literacy',
        title: 'Session Title to Be Announced (Editable Placeholder)',
        contributor: 'Guest Contributor — To Be Confirmed',
        isPlaceholder: true,
      },
      {
        id: 'd2-s7',
        time: '10:45 – 11:00 PM',
        format: 'Closing Address',
        pillar: 'Human Development',
        title: 'Final Charge, Next Steps & Closing Reflections',
        contributor: 'Ambassador Heartcode (Host)',
        isPlaceholder: false,
      },
    ],
  },
] as const;

export const HOST_PROFILE = {
  name: 'Ambassador Heartcode',
  role: 'Host & Convener · HEARTCODE 2026',
  portraitSrc: '/assets/heartcode/ambassador-heartcode-portrait.png',
  bioParagraphs: [
    'Ambassador Heartcode is the host and convener of HEARTCODE 2026 — The Knowledge & Human Advancement Experience, created to bring thoughtful dialogue, practical skills, and opportunity awareness together in one accessible online gathering.',
    '[Editable biography placeholder] Replace this section in src/data/eventContent.ts with your personal background, areas of work, leadership roles, initiatives, and the story behind founding HEARTCODE.',
    '[Editable mission note] Share what drives your commitment to empowering a generation across human development, technology, research, communication, and financial literacy.',
  ],
  note: 'Editable biography block — update directly in src/data/eventContent.ts without changing any layout code.',
} as const;

export interface GalleryDesign {
  id: string;
  src: string;
  title: string;
  subtitle: string;
  dimensionsLabel: string;
  alt: string;
}

export const EVENT_GALLERY: readonly GalleryDesign[] = [
  {
    id: 'main-flyer',
    src: '/assets/aistudio/file_00000000e19c8243b258a63be301734a_aaf894f7.png',
    title: 'Official Main Event Poster',
    subtitle: 'Nine Pillars Edition · Dates, Time & Live Format',
    dimensionsLabel: '1122 × 1402 px · 4:5 Portrait',
    alt: 'Approved HEARTCODE 2026 official main event flyer featuring Ambassador Heartcode, the nine HEARTCODE pillars, and event schedule for 29–30 December 2026.',
  },
  {
    id: 'gain-flyer',
    src: '/assets/aistudio/file_0000000095d481f48e80a2bb0321977a_ce291e88.png',
    title: "What You'll Gain Flyer",
    subtitle: 'Attendee Value Proposition & Highlights',
    dimensionsLabel: '1122 × 1402 px · 4:5 Portrait',
    alt: "Approved HEARTCODE 2026 What You'll Gain flyer listing future-ready knowledge, practical digital skills, expert insights and mentorship, networking opportunities, and talent exposure.",
  },
  {
    id: 'speakers-flyer',
    src: '/assets/aistudio/file_00000000957881f4ac4a301cf6c68dae_c4884dac.png',
    title: 'Call for Speakers Flyer',
    subtitle: 'Guest Contributor & Speaker Invitation',
    dimensionsLabel: '1122 × 1402 px · 4:5 Portrait',
    alt: 'Approved HEARTCODE 2026 Call for Speakers promotional flyer with the Heartcode emblem and signature royal blue and pink geometry.',
  },
] as const;

export const COMMON_COUNTRIES: readonly string[] = [
  'Nigeria',
  'Ghana',
  'Kenya',
  'South Africa',
  'Uganda',
  'Rwanda',
  'Cameroon',
  'Egypt',
  'Ethiopia',
  'United Kingdom',
  'United States',
  'Canada',
  'Germany',
  'Netherlands',
  'Ireland',
  'France',
  'India',
  'United Arab Emirates',
  'Australia',
  'Singapore',
  'Other',
] as const;
