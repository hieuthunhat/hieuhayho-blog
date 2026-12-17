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

it('lists only the stack in focus, with Spring Boot marked new', () => {
  render(<ToolsCard />);

  expect(stack.map(({ area }) => area)).toEqual(['backend', 'data', 'frontend', 'ai']);
  for (const gone of ['Codex', 'OpenAI', 'Gemini', 'Express', 'Weaviate', 'Shopify Functions']) {
    expect(screen.queryByText(gone)).toBeNull();
  }
  expect(screen.getByText('Spring Boot').closest('[data-tool]')).toHaveTextContent('Spring Bootnew');
  expect(screen.getByText('Koa').closest('[data-tool]')).toHaveTextContent(/^Koa$/);
});
