import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

it('keeps the runtime dependency graph of both package entries acyclic', () => {
  const visited = new Set();
  const path = [];
  function visit(file) {
    if (path.includes(file)) throw Error(`Circular dependency: ${[...path, file].join(' -> ')}`);
    if (visited.has(file)) return;
    path.push(file);
    const localRequire = createRequire(file);
    const source = readFileSync(file, 'utf8');
    for (const [, specifier] of source.matchAll(/\brequire\(["'](\.[^"']+)["']\)/g)) {
      visit(localRequire.resolve(specifier));
    }
    path.pop();
    visited.add(file);
  }
  for (const entry of ['lib/main.js', 'lib/experiments.js']) visit(resolve(entry));
  expect(visited.has(resolve('lib/classes/Loader.js'))).toBe(true);
  expect(visited.has(resolve('lib/classes/builders/ComponentsV2Builder.js'))).toBe(true);
});

it('supports standalone collapsible render callbacks through the public entry', () => {
  const { V2CollapsibleBuilder } = createRequire(import.meta.url)('../lib/main.js');
  const item = new V2CollapsibleBuilder().addItem('Info', child => child.addText('Details'));
  expect(item.toJSON().items[0].components).toEqual([{ type: 10, content: 'Details' }]);
});
