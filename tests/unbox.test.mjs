import assert from 'node:assert/strict';
import { test } from 'node:test';
import { removeBoxesFromMath } from '../unbox.ts';

// Run with Node 22.18 or newer: node --test tests/unbox.test.mjs
const fixtures = [
  ['$\\boxed{x}$', '$x$'],
  ['$$\n\\boxed{H\\approx\\frac{NI}{l_e}}\n$$', '$$\nH\\approx\\frac{NI}{l_e}\n$$'],
  ['\\boxed{\\frac{a}{b}}', '\\frac{a}{b}'],
  ['$\\frac\\boxed{x}{y}$', '$\\frac{x}{y}$'],
  ['$x^\\boxed{ab}$', '$x^{ab}$'],
  ['$\\boxed{\\boxed{x}}$', '$' + '{x}$'],
  ['$\\boxed{\\{x\\}}$', '$\\{x\\}$'],
  ['$$\\boxed{x% } ignored\n+ y}$$', '$$x% } ignored\n+ y$$'],
  ['One $\\boxed{x}$, two $\\boxed{y}$.', 'One $x$, two $y$.'],
  ['`$\\boxed{x}$` $\\boxed{y}$', '`$\\boxed{x}$` $y$'],
  ['> ~~~tex\n> $\\boxed{x}$\n> ~~~\n$\\boxed{y}$', '> ~~~tex\n> $\\boxed{x}$\n> ~~~\n$y$'],
];

for (const input of ['Use \\boxed{x} here.', '$\\boxed{x$', '$\\\\boxed{x}$',
  '$\\boxedOther{x}$', 'text \\$\\boxed{x}\\$', 'https://example.org/$\\boxed{x}$']) {
  fixtures.push([input, input]);
}

for (const [input, expected] of fixtures) {
  test(input, () => assert.equal(removeBoxesFromMath(input), expected));
}
