import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FInput, FSelect, FTextarea } from './Field';

it('keeps accessible base styles when a field receives extra classes', () => {
  const html = renderToStaticMarkup(<><FInput className="mono" /><FSelect className="grow"><option>Monday</option></FSelect><FTextarea className="mono" /></>);
  expect(html).toContain('class="f-input mono"');
  expect(html).toContain('class="f-select grow"');
  expect(html).toContain('class="f-textarea mono"');
});
