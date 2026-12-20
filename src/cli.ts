#!/usr/bin/env node
import { ALL_EXCHANGES, type ExchangeId } from './types.js';
import { fetchMarkets, inspectBase, searchMarkets } from './exchanges.js';
import { formatMarketsTable } from './format.js';

function printHelp(): void {
  console.log(`crypto-markets - Inspect live market specs across 10 crypto exchanges

Usage:
  crypto-markets inspect <BASE> [--quote USDT] [--exchanges a,b] [--json]
  crypto-markets list <EXCHANGE> [--quote USDT] [--limit 25] [--json]
  crypto-markets search <QUERY> [--exchanges a,b] [--limit 40] [--json]

Exchanges:
  ${ALL_EXCHANGES.join(', ')}

Examples:
  crypto-markets inspect BTC
  crypto-markets inspect ETH --quote USDC --json
  crypto-markets list hyperliquid --limit 15
  crypto-markets search SOL --exchanges hyperliquid,binance,okx,coinbase
`);
}

function parseExchanges(raw: string | undefined): ExchangeId[] | undefined {
  if (!raw) return undefined;
  const parts = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const valid = new Set<string>(ALL_EXCHANGES);
  const out: ExchangeId[] = [];
  for (const p of parts) {
    if (!valid.has(p)) {
      throw new Error(`Unknown exchange "${p}". Valid: ${ALL_EXCHANGES.join(', ')}`);
    }
    out.push(p as ExchangeId);
  }
  return out;
}

function getFlag(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const command = args[0];
  const target = args[1];
  const json = args.includes('--json');
  const quote = getFlag(args, '--quote');
  const exchanges = parseExchanges(getFlag(args, '--exchanges'));
  const limitRaw = getFlag(args, '--limit');
  const limit = limitRaw ? Number.parseInt(limitRaw, 10) : undefined;

  if (command === 'inspect') {
    if (!target) {
      throw new Error('Missing base asset. Example: crypto-markets inspect BTC');
    }
    const res = await inspectBase(target, { exchanges, quote });
    if (json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(formatMarketsTable(res.markets, res.errors));
    }
    return;
  }

  if (command === 'list') {
    if (!target) {
      throw new Error('Missing exchange name. Example: crypto-markets list hyperliquid');
    }
    const parsed = parseExchanges(target);
    const res = await fetchMarkets({ exchanges: parsed });
    let markets = res.markets;
    if (quote) {
      const q = quote.toUpperCase();
      markets = markets.filter((m) => m.quote === q);
    }
    if (limit && Number.isFinite(limit) && limit > 0) {
      markets = markets.slice(0, limit);
    }
    if (json) {
      console.log(JSON.stringify({ ...res, markets }, null, 2));
    } else {
      console.log(formatMarketsTable(markets, res.errors));
    }
    return;
  }

  if (command === 'search') {
    if (!target) {
      throw new Error('Missing search query. Example: crypto-markets search SOL');
    }
    const res = await searchMarkets(target, { exchanges, limit });
    if (json) {
      console.log(JSON.stringify(res, null, 2));
    } else {
      console.log(formatMarketsTable(res.markets, res.errors));
    }
    return;
  }

  throw new Error(`Unknown command "${command}". Run with --help for usage.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
