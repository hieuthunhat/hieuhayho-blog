import { render, screen } from '@testing-library/react';
import ToolsCard from '@/components/home/tools-card';
import { stack } from '@/content/stack';

it('renders every area and chip, without usage counts', () => {
  const { container } = render(<ToolsCard />);

  expect(Array.from(container.querySelectorAll('dt'), (label) => label.textContent)).toEqual(
    stack.map(({ area }, index) => `${String(index + 1).padStart(2, '0')}${area}`)
  );
  for (const { area, tools } of stack) {
    expect(screen.getByText(area)).toBeInTheDocument();
    for (const tool of tools) expect(screen.getByText(tool).textContent).toBe(tool);
  }
  expect(container.querySelector('sup')).toBeNull();
});
