// Display names for intro slides used as work letter images. Other slides keep their label.
export const slideLetterNames: Record<string, string> = { study: 'HANU' };

export type ExperienceRow = {
  years: string;
  role: string;
  org: string;
  line: string;
  /** What the role covered, one point per line. */
  points?: string[];
  tags: string[];
};

export const experience: ExperienceRow[] = [
  {
    years: '2025 — 2026',
    role: 'NodeJS Developer',
    org: 'Avada Group · AOV.ai',
    line: 'Full-stack on Shopify apps thousands of stores run on, in a team of five.',
    points: [
      'Built features end to end in Koa and React — recommendations, upsell widgets, an MCP server.',
      'Designed features before building them: the flows, the screens and the database schema.',
      'Integrated Shopify APIs, Functions and Checkout UI Extensions.',
      'Debugged production issues and handled merchant support tickets.',
    ],
    tags: ['Koa', 'Firebase', 'GraphQL', 'Shopify Functions', 'React'],
  },
  {
    years: '2022 — now',
    role: 'Software Engineering',
    org: 'HANU',
    // Same wording as the study slide in default-intro.ts.
    line: 'Began just as AI reached everyday tools — and kept building anyway.',
    points: [
      'Data structures and algorithms, and database design.',
      'Building apps end to end, plus the foundations of AI.',
    ],
    tags: ['student'],
  },
];
