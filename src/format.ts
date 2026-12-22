import type {
  BaseAssetComparison,
  ExchangeCoverageSummary,
} from './analytics.js';
import type { ExchangeError, MarketSpec } from './types.js';

function appendErrors(lines: string[], errors: ExchangeError[]): void {
  if (errors.length === 0) return;
  lines.push('');
  lines.push('Exchange errors:');
  for (const e of errors) {
    lines.push(`  - ${e.exchange}: ${e.message}`);
  }
}

function renderTable(headers: string[], rows: string[][]): string[] {
  const widths = headers.map((h, idx) =>
    Math.max(h.length, ...rows.map((r) => r[idx].length)),
  );
  const renderRow = (cols: string[]) =>
    cols.map((c, i) => c.padEnd(widths[i])).join('  ');

  const lines: string[] = [
    renderRow(headers),
    widths.map((w) => '-'.repeat(w)).join('  '),
  ];
  for (const r of rows) {
    lines.push(renderRow(r));
  }
  return lines;
}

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

  const lines: string[] =
    rows.length === 0
      ? ['No matching markets found.']
      : renderTable(headers, rows);

  appendErrors(lines, errors);
  return lines.join('\n');
}

export function formatBaseComparison(
  comparison: BaseAssetComparison,
  errors: ExchangeError[],
): string {
  const lines: string[] = [];
  const label = comparison.quote
    ? `${comparison.base}/${comparison.quote}`
    : comparison.base;
  lines.push(
    `Comparison for ${label}: ${comparison.totalMatches} market(s) across ${comparison.exchangesCovered.length} exchange(s) (${comparison.perpVenues} perp, ${comparison.spotVenues} spot)`,
  );

  if (comparison.finestTick) {
    lines.push(
      `  Finest tick size:   ${comparison.finestTick.raw} (${comparison.finestTick.exchange} ${comparison.finestTick.symbol})`,
    );
  }
  if (comparison.smallestStep) {
    lines.push(
      `  Smallest step size: ${comparison.smallestStep.raw} (${comparison.smallestStep.exchange} ${comparison.smallestStep.symbol})`,
    );
  }
  if (comparison.lowestMinSize) {
    lines.push(
      `  Lowest min size:    ${comparison.lowestMinSize.raw} (${comparison.lowestMinSize.exchange} ${comparison.lowestMinSize.symbol})`,
    );
  }
  if (comparison.highestLeverage) {
    lines.push(
      `  Highest leverage:   ${comparison.highestLeverage.maxLeverage}x (${comparison.highestLeverage.exchange} ${comparison.highestLeverage.symbol})`,
    );
  }

  if (comparison.markets.length > 0) {
    lines.push('');
    lines.push(formatMarketsTable(comparison.markets, []));
  }

  appendErrors(lines, errors);
  return lines.join('\n');
}

export function formatExchangeCoverage(
  summaries: ExchangeCoverageSummary[],
  errors: ExchangeError[],
): string {
  const headers = [
    'EXCHANGE',
    'TOTAL',
    'PERP',
    'SPOT',
    'ACTIVE',
    'QUOTES',
    'MAX LEV',
    'FINEST TICK',
  ];

  const rows = summaries.map((s) => [
    s.exchange,
    String(s.totalMarkets),
    String(s.perpCount),
    String(s.spotCount),
    String(s.activeCount),
    String(s.uniqueQuotes.length),
    s.maxLeverage !== null ? `${s.maxLeverage}x` : '-',
    s.finestTickSize ?? '-',
  ]);

  const lines: string[] =
    rows.length === 0
      ? ['No exchange market summaries available.']
      : renderTable(headers, rows);

  appendErrors(lines, errors);
  return lines.join('\n');
}
