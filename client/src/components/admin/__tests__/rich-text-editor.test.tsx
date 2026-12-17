import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import type { Editor } from '@tiptap/react';
import RichTextEditor from '@/components/admin/rich-text-editor';

vi.mock('@/lib/api', () => ({
  api: { admin: { uploads: { create: vi.fn() } } },
}));

const sample = `## A short list

Some **bold** and *italic* text with a [link](https://example.com).

- Fewer colors
- Fewer modes

1. first
2. second

> a quote

\`\`\`ts
const x = 1;
\`\`\`

![alt text](https://example.com/a.png)

| a | b |
| --- | --- |
| 1 | 2 |`;

describe('<RichTextEditor />', () => {
  it('renders markdown content as rich text', async () => {
    render(<RichTextEditor value={sample} onChange={() => {}} />);
    await waitFor(() => expect(screen.getByText('Fewer colors')).toBeInTheDocument());
    expect(screen.getByText('bold').tagName).toBe('STRONG');
    expect(screen.getByRole('heading', { level: 2, name: 'A short list' })).toBeInTheDocument();
  });

  it('emits markdown that round-trips the main GFM constructs', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<RichTextEditor value={sample} onChange={onChange} />);
    await waitFor(() => screen.getByText('Fewer colors'));

    // any document change triggers onChange with the serialized markdown
    await user.click(screen.getByRole('button', { name: /divider/i }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const md: string = onChange.mock.calls.at(-1)![0];

    expect(md).toContain('## A short list');
    expect(md).toContain('**bold**');
    expect(md).toMatch(/[*_]italic[*_]/);
    expect(md).toContain('[link](https://example.com)');
    expect(md).toMatch(/- Fewer colors\n- Fewer modes/);
    expect(md).toMatch(/1\. first\n2\. second/);
    expect(md).toContain('> a quote');
    expect(md).toContain('```ts\nconst x = 1;\n```');
    expect(md).toContain('![alt text](https://example.com/a.png)');
    expect(md).toMatch(/\| a\s*\| b\s*\|/);
  });

  it('round-trips text colors and highlights through markdown', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const md = 'a <span data-color="red">warm</span> and <mark data-color="yellow">lit</mark> word';
    render(<RichTextEditor value={md} onChange={onChange} />);
    await waitFor(() => expect(screen.getByText('warm')).toHaveAttribute('data-color', 'red'));
    expect(screen.getByText('lit').tagName).toBe('MARK');

    await user.click(screen.getByRole('button', { name: /divider/i }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const out: string = onChange.mock.calls.at(-1)![0];
    expect(out).toContain('<span data-color="red">warm</span>');
    expect(out).toContain('<mark data-color="yellow">lit</mark>');
  });

  it('colors the selection from the color menu', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<RichTextEditor value="hello" onChange={onChange} />);
    await screen.findByText('hello');
    // jsdom selections don't reach ProseMirror; select through the editor Tiptap hangs on its DOM node
    const dom = screen.getByLabelText('post content') as HTMLElement & { editor: Editor };
    act(() => {
      dom.editor.commands.selectAll();
    });

    await user.click(screen.getAllByRole('button', { name: /text color/i })[0]);
    await user.click(screen.getByRole('button', { name: 'Text: Blue' }));
    await waitFor(() =>
      expect(onChange.mock.calls.at(-1)?.[0]).toBe('<span data-color="blue">hello</span>')
    );
    await user.click(screen.getAllByRole('button', { name: /^highlight$/i })[0]);
    await user.click(screen.getByRole('button', { name: 'Highlight: Green' }));
    await waitFor(() => expect(onChange.mock.calls.at(-1)?.[0]).toMatch(/<mark data-color="green">/));
    await user.click(screen.getAllByRole('button', { name: /^highlight$/i })[0]);
    await user.click(screen.getByRole('button', { name: 'Highlight: None' }));
    await waitFor(() => expect(onChange.mock.calls.at(-1)?.[0]).toBe('<span data-color="blue">hello</span>'));
  });

  it('toggles a yellow highlight with the keyboard shortcut', async () => {
    const onChange = vi.fn();
    render(<RichTextEditor value="hello" onChange={onChange} />);
    await screen.findByText('hello');
    const dom = screen.getByLabelText('post content') as HTMLElement & { editor: Editor };
    act(() => {
      dom.editor.commands.selectAll();
    });
    act(() => {
      dom.editor.commands.keyboardShortcut('Mod-Shift-h');
    });
    await waitFor(() => expect(onChange.mock.calls.at(-1)?.[0]).toBe('<mark data-color="yellow">hello</mark>'));
  });

  it('exposes a labelled toolbar', () => {
    render(<RichTextEditor value="" onChange={() => {}} />);
    for (const name of [/bold/i, /italic/i, /text color/i, /^highlight$/i, /heading 2/i, /bullet list/i, /insert image/i, /undo/i]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });
});
