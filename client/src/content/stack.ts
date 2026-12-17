export const stack: { area: string; tools: string[] }[] = [
  { area: 'backend', tools: ['Koa', 'GraphQL', 'Spring Boot'] },
  { area: 'data', tools: ['Firebase', 'PostgreSQL'] },
  { area: 'frontend', tools: ['React'] },
  { area: 'ai', tools: ['Claude', 'Agent orchestration', 'MCP', 'RAG'] },
];

// Tools picked up recently, shown with a "new" tag.
export const newTools = new Set(['Spring Boot']);
