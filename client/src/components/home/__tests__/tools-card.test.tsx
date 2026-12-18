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
    for (const { name } of tools) expect(screen.getByText(name).textContent).toBe(name);
  }
  expect(container.querySelector('sup')).toBeNull();
});

it('lists only the stack in focus, with Spring Boot marked new', () => {
  render(<ToolsCard />);

  expect(stack.map(({ area }) => area)).toEqual(['backend', 'data', 'frontend', 'ai']);
  for (const gone of ['Codex', 'OpenAI', 'Gemini', 'Express', 'Weaviate', 'Shopify Functions']) {
    expect(screen.queryByText(gone)).toBeNull();
  }
  expect(screen.getByText('Spring Boot').closest('[data-tool]')).toHaveTextContent('Spring Bootnew↗');
  expect(screen.getByText('Koa').closest('[data-tool]')).toHaveTextContent(/^Koa↗$/);
});

it('links every tool to its site in a new tab', () => {
  render(<ToolsCard />);
  const sites: Record<string, string> = {
    Koa: 'https://koajs.com',
    GraphQL: 'https://graphql.org',
    'Spring Boot': 'https://spring.io/projects/spring-boot',
    Firebase: 'https://firebase.google.com',
    PostgreSQL: 'https://www.postgresql.org',
    React: 'https://react.dev',
    Claude: 'https://www.anthropic.com/claude',
    'Agent orchestration': 'https://www.anthropic.com/engineering/building-effective-agents',
    MCP: 'https://modelcontextprotocol.io',
    RAG: 'https://en.wikipedia.org/wiki/Retrieval-augmented_generation',
  };
  expect(stack.flatMap(({ tools }) => tools.map(({ name }) => name)).sort()).toEqual(Object.keys(sites).sort());
  for (const [name, href] of Object.entries(sites)) {
    const link = screen.getByText(name).closest('a')!;
    expect(link).toHaveAttribute('href', href);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    expect(screen.getByRole('link', { name: new RegExp(`^${name}`) })).toBe(link);
  }
});
