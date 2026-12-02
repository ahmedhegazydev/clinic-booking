import { Fragment, type ReactNode } from 'react';

// Article bodies come from Strapi as simple Markdown (paragraphs, lists, **bold**).
// Rendered as React elements, not raw HTML, so CMS content can never inject scripts.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong> : <Fragment key={index}>{part}</Fragment>,
  );
}

export function Markdown({ source }: { source: string }) {
  return (
    <>
      {source.split(/\n{2,}/).map((block, index) => {
        const lines = block.split('\n');
        if (lines.every((line) => /^(\d+\.|[-*])\s/.test(line))) {
          const ordered = /^\d+\./.test(lines[0]);
          const items = lines.map((line, i) => <li key={i}>{inline(line.replace(/^(\d+\.|[-*])\s/, ''))}</li>);
          return ordered ? <ol key={index}>{items}</ol> : <ul key={index}>{items}</ul>;
        }
        return <p key={index}>{inline(lines.join(' '))}</p>;
      })}
    </>
  );
}
