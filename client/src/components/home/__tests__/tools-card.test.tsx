import { beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ToolsCard from '@/components/home/tools-card';
import { stack, toolCounts } from '@/content/stack';
import { seedProjects } from '@/content/seed-projects';
import { api } from '@/lib/api';
import { resetProjectsCache } from '@/lib/use-projects';

vi.mock('@/lib/api', () => ({
  api: { projects: { list: vi.fn() } },
}));

const projects = [
  { ...seedProjects[0], tags: ['react', 'Koa'] },
  { ...seedProjects[1], tags: ['React'] },
];

beforeEach(() => {
  resetProjectsCache();
  vi.mocked(api.projects.list).mockReset();
});

it('counts tools from project tags case-insensitively', () => {
  expect(toolCounts(projects)).toEqual(new Map([['react', 2], ['koa', 1]]));
  expect(toolCounts([{ ...projects[0], tags: ['react', 'React'] }]).get('react')).toBe(1);
  expect(toolCounts([]).size).toBe(0);
});

it('renders every area and chip, with counts only where used', async () => {
  vi.mocked(api.projects.list).mockResolvedValue(projects);
  const { container } = render(<ToolsCard />);

  expect(await screen.findByText('×1')).toBeInTheDocument();
  expect(Array.from(container.querySelectorAll('dt'), (label) => label.textContent)).toEqual(
    stack.map(({ area }, index) => `${String(index + 1).padStart(2, '0')}${area}`)
  );
  for (const { area, tools } of stack) {
    expect(screen.getByText(area)).toBeInTheDocument();
    for (const tool of tools) {
      const chip = screen.getByText(tool);
      const count = toolCounts(projects).get(tool.toLowerCase());
      expect(chip.textContent).toBe(`${tool}${count ? `×${count}` : ''}`);
      expect(chip.querySelector('sup')?.textContent ?? null).toBe(count ? `×${count}` : null);
    }
  }
  expect(screen.getByText('Koa')).toHaveTextContent('Koa×1');
  expect(screen.getByText('Node.js')).toHaveTextContent(/^Node\.js$/);
});
