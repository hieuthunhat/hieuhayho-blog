import type { IntroInput } from '@/lib/types';

// Portrait in the greeting panel's frame. null shows a hatched placeholder until the owner sends the photo.
export const GREETING_PORTRAIT: string | null = '/intro/greeting-portrait.svg';

// Shown until an intro is saved in /admin/intro, or when /api/intro is unreachable.
export const defaultIntro: IntroInput = {
  slides: [
    {
      label: 'about me',
      body: 'I’m Nguyen Trong Hieu, a software engineer in Ha Noi. I started writing code at 17 and have kept at it ever since.\n\nSince 2025 I’ve built AOV.ai at Avada Group — Shopify apps that ~5,500 stores run on, rated 4.9/5. I take features end to end: flows and schema first, then Koa and React, then the support tickets after launch.',
      // Portrait of the owner — photo supplied by the owner (2026-12-18).
      image: '/intro/portrait.jpg',
    },
    {
      label: 'study',
      body: 'Software Engineering at Hanoi University (HANU), since 2022.\n\n- Began just as AI reached everyday tools — and kept building anyway.\n- Data structures and algorithms, and database design.\n- Building apps end to end, plus the foundations of AI.',
      // Hanoi University main gate — photo supplied by the owner (2026-12-18).
      image: '/intro/hanoi-university-gate.jpg',
    },
    {
      label: 'hobby',
      body: 'Off the clock: reading, side projects and history.\n\n- Psychology books — why people think and act the way they do.\n- Code for fun — small things nobody asked for, just to see if they work.\n- History — the past explains a lot of the present.',
      // "Summer Reading" — Morgan Harper Nichols, Wikimedia Commons, CC0.
      image: '/intro/reading.jpg',
    },
  ],
  stats: [
    { label: 'production projects', value: '6' },
    { label: 'Shopify stores served', value: '~5,500' },
    { label: 'app store rating', value: '4.9/5' },
    { label: 'working since', value: '2025' },
  ],
};
