import type { Project } from '@/lib/types';

export const stack: { area: string; tools: string[] }[] = [
  { area: 'backend', tools: ['Node.js', 'Koa', 'Express', 'GraphQL', 'Spring Boot'] },
  { area: 'data', tools: ['Firebase', 'PostgreSQL', 'Weaviate'] },
  { area: 'frontend', tools: ['React', 'TypeScript', 'Polaris', 'Tailwind'] },
  { area: 'shopify', tools: ['Shopify Functions', 'Checkout UI Extensions', 'Liquid'] },
  { area: 'ai', tools: ['Claude', 'Codex', 'Agent orchestration', 'MCP', 'RAG', 'OpenAI', 'Gemini'] },
];

export function toolCounts(projects: Project[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const project of projects) {
    // Count projects using a tool, even when their tags repeat it.
    for (const tag of new Set(project.tags.map((tag) => tag.toLowerCase()))) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return counts;
}
