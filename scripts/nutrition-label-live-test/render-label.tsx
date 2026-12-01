/** Renders the real next-natives NutritionLabel to a standalone HTML page. */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NutritionLabel } from '../../../next-natives/src/nutrition-label';
import type { NutrientValues } from '../../packages/react-natives/src/nutrition-label/fda';

const here = path.dirname(fileURLToPath(import.meta.url));

export interface RenderInput {
  title: string;
  subtitle?: string;
  servingsPerContainer?: string | number;
  servingSize: string;
  calories: number;
  nutrients: NutrientValues;
  notes?: string[];
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function renderLabelPage(input: RenderInput, outFile: string) {
  const label = renderToStaticMarkup(
    <NutritionLabel
      servingsPerContainer={input.servingsPerContainer}
      servingSize={input.servingSize}
      calories={input.calories}
      nutrients={input.nutrients}
    />,
  );
  const css = fs.readFileSync(path.join(here, 'label.css'), 'utf8');
  const notes = (input.notes ?? []).map((n) => `<li>${esc(n)}</li>`).join('');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(input.title)} - Nutrition Facts</title><style>${css}
body{font-family:system-ui,sans-serif;background:#f3f4f6;margin:0;padding:32px;color:#111}h1{font-size:28px;margin:0 0 4px}.sub{color:#555;margin:0 0 24px}.wrap{display:flex;flex-wrap:wrap;gap:32px;align-items:flex-start}ul{max-width:520px;font-size:14px;line-height:1.5;padding-left:18px}</style></head><body>
<h1>${esc(input.title)}</h1><p class="sub">${esc(input.subtitle ?? '')}</p>
<div class="wrap">${label}${notes ? `<div><strong>Calculation notes</strong><ul>${notes}</ul></div>` : ''}</div></body></html>`;
  fs.writeFileSync(outFile, html);
  return outFile;
}
