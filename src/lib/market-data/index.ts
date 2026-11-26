import type { FullStockData, MarketOverview, ScannerResult, AIMarketSummary } from '../types';
import { getMockStockData, getMockMarketOverview, getMockScannerResults, getMockAIMarketSummary } from './mock-data';
import { searchNSEUniverse } from './nse-universe';
import { YahooFinanceProvider } from './yahoo-provider';

const PROVIDER = process.env.MARKET_DATA_PROVIDER || 'yahoo';

export interface MarketDataProvider {
  getStockData(symbol: string): Promise<FullStockData>;
  getMarketOverview(): Promise<MarketOverview>;
  getScannerResults(scannerType: string): Promise<ScannerResult[]>;
  getAIMarketSummary(): Promise<AIMarketSummary>;
  searchSymbols(query: string): Promise<{ symbol: string; name: string; exchange: string }[]>;
}

class MockProvider implements MarketDataProvider {
  async getStockData(symbol: string): Promise<FullStockData> {
    await new Promise(r => setTimeout(r, 600)); // Simulate API delay
    return getMockStockData(symbol);
  }
  async getMarketOverview(): Promise<MarketOverview> {
    await new Promise(r => setTimeout(r, 400));
    return getMockMarketOverview();
  }
  async getScannerResults(scannerType: string): Promise<ScannerResult[]> {
    await new Promise(r => setTimeout(r, 500));
    return getMockScannerResults(scannerType);
  }
  async getAIMarketSummary(): Promise<AIMarketSummary> {
    await new Promise(r => setTimeout(r, 300));
    return getMockAIMarketSummary();
  }
  async searchSymbols(query: string): Promise<{ symbol: string; name: string; exchange: string }[]> {
    return searchNSEUniverse(query, 10);
  }
}

// TODO: class YahooProvider implements MarketDataProvider { ... }
// TODO: class UpstoxProvider implements MarketDataProvider { ... }

function createProvider(): MarketDataProvider {
  switch (PROVIDER.toLowerCase()) {
    case 'mock':
      return new MockProvider();
    case 'yahoo':
    default:
      return new YahooFinanceProvider();
  }
}

export const marketData = createProvider();
