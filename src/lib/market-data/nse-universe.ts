import nseStocksRaw from './nse-stocks.json'

export interface NSEStockItem {
  symbol: string
  name: string
  exchange: 'NSE' | 'BSE'
}

const NSE_STOCKS: NSEStockItem[] = nseStocksRaw as NSEStockItem[]

// Fast O(1) lookup map for symbol details
const STOCK_MAP = new Map<string, NSEStockItem>()
for (const stock of NSE_STOCKS) {
  STOCK_MAP.set(stock.symbol.toUpperCase(), stock)
}

export function getAllNSEStocks(): NSEStockItem[] {
  return NSE_STOCKS
}

export function findNSEStock(symbol: string): NSEStockItem | undefined {
  if (!symbol) return undefined
  return STOCK_MAP.get(symbol.trim().toUpperCase())
}

export function searchNSEUniverse(query: string, limit = 10): NSEStockItem[] {
  const q = query.trim().toUpperCase()
  if (!q) return []

  const exactMatches: NSEStockItem[] = []
  const prefixMatches: NSEStockItem[] = []
  const containsSymbolMatches: NSEStockItem[] = []
  const nameMatches: NSEStockItem[] = []

  const qLower = query.trim().toLowerCase()

  for (const stock of NSE_STOCKS) {
    const sym = stock.symbol
    const nameLower = stock.name.toLowerCase()

    if (sym === q) {
      exactMatches.push(stock)
    } else if (sym.startsWith(q)) {
      prefixMatches.push(stock)
    } else if (sym.includes(q)) {
      containsSymbolMatches.push(stock)
    } else if (nameLower.includes(qLower)) {
      nameMatches.push(stock)
    }

    if (exactMatches.length + prefixMatches.length >= limit * 2) {
      break
    }
  }

  const results = [
    ...exactMatches,
    ...prefixMatches,
    ...containsSymbolMatches,
    ...nameMatches,
  ]

  // Remove duplicates while preserving order
  const seen = new Set<string>()
  const uniqueResults: NSEStockItem[] = []

  for (const item of results) {
    if (!seen.has(item.symbol)) {
      seen.add(item.symbol)
      uniqueResults.push(item)
      if (uniqueResults.length >= limit) break
    }
  }

  return uniqueResults
}
