import { render } from '@testing-library/react';
import { Markdown } from './markdown';

describe('Markdown', () => {
  it('renders paragraphs, bold text and numbered lists', () => {
    const { container } = render(<Markdown source={'First **bold** line\n\n1. one\n2. two'} />);
    expect(container.querySelector('p strong')?.textContent).toBe('bold');
    expect(container.querySelectorAll('ol li')).toHaveLength(2);
  });

  it('shows HTML from the CMS as text instead of running it', () => {
    const { container } = render(<Markdown source={'<img src=x onerror="alert(1)">'} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('<img');
  });
});
