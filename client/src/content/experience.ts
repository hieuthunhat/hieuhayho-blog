// Display names for intro slides used as work letter images. Other slides keep their label.
export const slideLetterNames: Record<string, string> = { study: 'HANU' };

export type ExperienceRow = {
  years: string;
  role: string;
  org: string;
  line: string;
  tags: string[];
};

export const experience: ExperienceRow[] = [
  {
    years: '2025 — now',
    role: 'NodeJS Developer',
    org: 'Avada Group · AOV.ai',
    line: 'Shopify apps that thousands of stores run on — post-purchase and checkout upsell, from the Koa + Firebase services to the React admin merchants use every day.',
    tags: ['Koa', 'Firebase', 'Shopify Functions', 'React'],
  },
  {
    years: '2022 — now',
    role: 'Software Engineering',
    org: 'HANU',
    line: 'Started just as AI began showing up in everyday tools — and kept building anyway.',
    tags: ['student'],
  },
];
