import { createContext, useContext, useState, useEffect } from 'react';

export type Currency = 'USD' | 'EUR' | 'AED';

interface CurrencyInfo {
  code: Currency;
  symbol: string;
  label: string;
  /** Conversion rate FROM USD to this currency (1 USD = `rate` units) */
  rateFromUsd: number;
}

export const currencyInfo: Record<Currency, CurrencyInfo> = {
  USD: { code: 'USD', symbol: '$', label: 'US Dollar', rateFromUsd: 1 },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro', rateFromUsd: 0.92 },
  AED: { code: 'AED', symbol: 'AED', label: 'UAE Dirham', rateFromUsd: 3.67 },
};

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  /** Convert a numeric amount from `from` currency to the user's selected currency. */
  convert: (amount: number, from: Currency) => number;
  /** Format an amount as just the number (no symbol/code). */
  formatAmount: (amount: number, from: Currency) => string;
  /** Format an amount with the appropriate symbol/code. */
  format: (amount: number, from: Currency) => string;
  symbol: string;
}

function defaultConvert(amount: number, from: Currency): number {
  // USD baseline conversion
  const usd = amount / currencyInfo[from].rateFromUsd;
  return usd * currencyInfo.USD.rateFromUsd;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: 'USD',
  setCurrency: () => {},
  convert: defaultConvert,
  formatAmount: (a) => `${a}`,
  format: (a) => `$${a}`,
  symbol: '$',
});

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>(() => {
    const saved = localStorage.getItem('rover-currency');
    return saved === 'USD' || saved === 'EUR' || saved === 'AED' ? saved : 'USD';
  });

  useEffect(() => {
    localStorage.setItem('rover-currency', currency);
  }, [currency]);

  const setCurrency = (c: Currency) => setCurrencyState(c);

  const convert = (amount: number, from: Currency): number => {
    if (from === currency) return amount;
    // Cross-rate via USD: amount → USD → target
    const usd = amount / currencyInfo[from].rateFromUsd;
    return usd * currencyInfo[currency].rateFromUsd;
  };

  const formatAmount = (amount: number, from: Currency): string => {
    return convert(amount, from).toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  };

  const format = (amount: number, from: Currency): string => {
    const formatted = formatAmount(amount, from);
    const info = currencyInfo[currency];
    return currency === 'AED' ? `${formatted} AED` : `${info.symbol}${formatted}`;
  };

  const symbol = currencyInfo[currency].symbol;

  return (
    <CurrencyContext.Provider
      value={{ currency, setCurrency, convert, formatAmount, format, symbol }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export const useCurrency = () => useContext(CurrencyContext);
