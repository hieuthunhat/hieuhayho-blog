// Each tool links to its home site; concepts without one (agent orchestration, RAG) link to a canonical explainer.
export const stack: { area: string; tools: { name: string; href: string }[] }[] = [
  {
    area: 'backend',
    tools: [
      { name: 'Koa', href: 'https://koajs.com' },
      { name: 'GraphQL', href: 'https://graphql.org' },
      { name: 'Spring Boot', href: 'https://spring.io/projects/spring-boot' },
    ],
  },
  {
    area: 'data',
    tools: [
      { name: 'Firebase', href: 'https://firebase.google.com' },
      { name: 'PostgreSQL', href: 'https://www.postgresql.org' },
    ],
  },
  { area: 'frontend', tools: [{ name: 'React', href: 'https://react.dev' }] },
  {
    area: 'ai',
    tools: [
      { name: 'Claude', href: 'https://www.anthropic.com/claude' },
      { name: 'Agent orchestration', href: 'https://www.anthropic.com/engineering/building-effective-agents' },
      { name: 'MCP', href: 'https://modelcontextprotocol.io' },
      { name: 'RAG', href: 'https://en.wikipedia.org/wiki/Retrieval-augmented_generation' },
    ],
  },
];

// Tools picked up recently, shown with a "new" tag.
export const newTools = new Set(['Spring Boot']);
