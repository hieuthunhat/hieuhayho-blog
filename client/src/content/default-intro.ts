import type { IntroInput } from '@/lib/types';

// Portrait in the greeting panel's frame. null shows a hatched placeholder until the owner sends the photo.
export const GREETING_PORTRAIT: string | null = null;

// Shown until an intro is saved in /admin/intro, or when /api/intro is unreachable.
export const defaultIntro: IntroInput = {
  slides: [
    {
      label: 'about me',
      body: 'I’m Nguyễn Trọng Hiếu. I started writing code at 17 and have kept at it ever since.',
      // Portrait of the owner — photo supplied by the owner (2026-12-18).
      image: '/intro/portrait.jpg',
    },
    {
      label: 'study',
      body: 'I’m studying Software Engineering at Hanoi University (HANU). I started in 2022, just as AI was beginning to show up in everyday tools and people were asking whether learning to code still made sense. It didn’t shake my decision — I wanted to build software, and I still do.\n\nThere I learned what I lean on every day: data structures and algorithms, building apps end to end, designing databases, and the foundations of AI.',
      // Hanoi University main gate — photo supplied by the owner (2026-12-18).
      image: '/intro/hanoi-university-gate.jpg',
    },
    {
      label: 'hobby',
      body: 'Off the clock, I read, code and dig into history. Psychology books, mostly — I want to know why people think and act the way they do. I code for fun, on things nobody asked for, just to see if they work. And I read history, because the past explains a lot of the present.',
      // "Summer Reading" — Morgan Harper Nichols, Wikimedia Commons, CC0.
      image: '/intro/reading.jpg',
    },
  ],
  stats: [
    { label: 'production projects', value: '6' },
    { label: 'Shopify stores served', value: '~5,500' },
    { label: 'app store rating', value: '4.9★' },
    { label: 'working since', value: '2025' },
  ],
};
