import type { IntroInput } from '@/lib/types';

// Shown until an intro is saved in /admin/intro, or when /api/intro is unreachable.
export const defaultIntro: IntroInput = {
  badge: 'fullstack developer · Hanoi',
  heading: 'Hi, I’m Hiếu — a fullstack developer in Hanoi.',
  slides: [
    {
      label: 'about me',
      body: 'I’m Nguyễn Trọng Hiếu. I started writing code at 17 and have kept at it ever since — today I build web products end to end, from the API and the database to the screens people click through.',
      // Hoàn Kiếm Lake, Hanoi — Daderot, Wikimedia Commons, CC0.
      image: '/intro/hanoi-hoan-kiem-lake.jpg',
    },
    {
      label: 'study',
      body: 'I’m studying Software Engineering at Hanoi University (HANU). I started in 2022, just as AI was beginning to show up in everyday tools and people were asking whether learning to code still made sense. It didn’t shake my decision — I wanted to build software, and I still do.',
      // Hanoi University campus — Amenoc, Wikimedia Commons, CC0.
      image: '/intro/hanoi-university.jpg',
    },
    {
      label: 'work',
      body: 'I’ve been building software professionally since 2025 — mostly Shopify apps that thousands of stores run on, from the Koa and Firebase services behind them to the React admin merchants use every day.\n\nLately I’m most drawn to AI: putting models into real products and orchestrating agents so they get actual work done, while designing systems that meet what users expect and still make sense for the business that runs them.',
      image: '/projects/aov-post-purchase-upsell.jpg',
    },
  ],
  stats: [
    { label: 'production projects', value: '6' },
    { label: 'Shopify stores served', value: '~5,500' },
    { label: 'app store rating', value: '4.9★' },
    { label: 'working since', value: '2025' },
  ],
};
