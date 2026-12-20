import type { ExchangeError, MarketSpec } from './types.js';

export function formatMarketsTable(
  markets: MarketSpec[],
  errors: ExchangeError[],
): string {
  const headers = [
    'EXCHANGE',
    'TYPE',
    'SYMBOL',
    'QUOTE',
    'TICK SIZE',
    'STEP SIZE',
    'MIN SIZE',
    'MAX LEV',
    'STATUS',
  ];

  const rows = markets.map((m) => [
    m.exchange,
    m.marketType,
    m.symbol,
    m.quote,
    m.tickSize,
    m.stepSize,
    m.minSize,
    m.maxLeverage !== undefined ? `${m.maxLeverage}x` : '-',
    m.status,
  ]);

  const widths = headers.map((h, idx) =>
    Math.max(h.length, ...rows.map((r) => r[idx].length)),
  );

  const renderRow = (cols: string[]) =>
    cols.map((c, i) => c.padEnd(widths[i])).join('  ');

  const lines: string[] = [];
  if (rows.length === 0) {
    lines.push('No matching markets found.');
  } else {
    lines.push(renderRow(headers));
    lines.push(widths.map((w) => '-'.repeat(w)).join('  '));
    for (const r of rows) {
      lines.push(renderRow(r));
    }
  }

  if (errors.length > 0) {
    lines.push('');
    lines.push('Exchange errors:');
    for (const e of errors) {
      lines.push(`  - ${e.exchange}: ${e.message}`);
    }
  }

  return lines.join('\n');
}
