import type { ReactNode } from 'react';

function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(\*\*|__)(.+?)\3|~~(.+?)~~|`([^`]+)`|(\*|_)([^\n]+?)\7|(https?:\/\/[^\s]+)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const key = `inline-${match.index}`;
    if (match[1] && match[2]) {
      parts.push(<a key={key} href={match[2]} target="_blank" rel="noreferrer" className="underline decoration-[var(--color-accent)] underline-offset-2">{match[1]}</a>);
    } else if (match[4]) {
      parts.push(<strong key={key} className="font-semibold">{match[4]}</strong>);
    } else if (match[5]) {
      parts.push(<del key={key}>{match[5]}</del>);
    } else if (match[6]) {
      parts.push(<code key={key} className="rounded bg-[var(--color-sheet-2)] px-1 py-0.5 font-mono text-[0.92em]">{match[6]}</code>);
    } else if (match[8]) {
      parts.push(<em key={key}>{match[8]}</em>);
    } else if (match[9]) {
      parts.push(<a key={key} href={match[9]} target="_blank" rel="noreferrer" className="underline decoration-[var(--color-accent)] underline-offset-2">{match[9]}</a>);
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Small, escaped-by-React Markdown renderer for model responses. */
export function Markdown({ value }: { value: string }) {
  const lines = value.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let ordered = false;
  let code: string[] = [];
  let inCode = false;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(<p key={`p-${blocks.length}`} className="my-1.5 leading-relaxed">{paragraph.map((line, i) => <span key={i}>{i > 0 && <br />}{inline(line)}</span>)}</p>);
    paragraph = [];
  };
  const flushList = () => {
    if (!list.length) return;
    const children = list.map((item, i) => <li key={i} className="pl-0.5 leading-relaxed">{inline(item)}</li>);
    blocks.push(ordered
      ? <ol key={`ol-${blocks.length}`} className="my-2 list-decimal space-y-1 pl-5">{children}</ol>
      : <ul key={`ul-${blocks.length}`} className="my-2 list-disc space-y-1 pl-5">{children}</ul>);
    list = [];
  };
  const flush = () => { flushParagraph(); flushList(); };

  for (const line of lines) {
    if (inCode) {
      if (/^\s*```/.test(line)) {
        blocks.push(<pre key={`code-${blocks.length}`} className="my-2 overflow-x-auto rounded bg-[var(--color-sheet-2)] p-2.5 font-mono text-[11.5px] leading-relaxed"><code>{code.join('\n')}</code></pre>);
        code = [];
        inCode = false;
      } else code.push(line);
      continue;
    }
    if (/^\s*```/.test(line)) { flush(); code = []; inCode = true; continue; }
    if (!line.trim()) { flush(); continue; }

    const heading = line.match(/^\s{0,3}(#{1,3})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      flush();
      const Tag = heading[1].length === 1 ? 'h3' : 'h4';
      blocks.push(<Tag key={`h-${blocks.length}`} className="mt-2.5 mb-1 font-semibold leading-snug">{inline(heading[2])}</Tag>);
      continue;
    }
    if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      flush();
      blocks.push(<hr key={`hr-${blocks.length}`} className="my-2 border-[var(--color-line)]" />);
      continue;
    }
    const quote = line.match(/^\s{0,3}>\s?(.*)$/);
    if (quote) {
      flush();
      blocks.push(<blockquote key={`q-${blocks.length}`} className="my-2 border-l-2 border-[var(--color-accent)] pl-2.5 text-[var(--color-mute)]">{inline(quote[1])}</blockquote>);
      continue;
    }
    const item = line.match(/^\s*(?:(\d+)[.)]|[-*+])\s+(.+)$/);
    if (item) {
      flushParagraph();
      const nextOrdered = !!item[1];
      if (list.length && ordered !== nextOrdered) flushList();
      ordered = nextOrdered;
      list.push(item[2]);
      continue;
    }
    flushList();
    paragraph.push(line);
  }

  if (inCode) blocks.push(<pre key={`code-${blocks.length}`} className="my-2 overflow-x-auto rounded bg-[var(--color-sheet-2)] p-2.5 font-mono text-[11.5px] leading-relaxed"><code>{code.join('\n')}</code></pre>);
  flush();
  return <div className="iterra-markdown">{blocks}</div>;
}
