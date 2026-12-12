import React from 'react';
import { Currency, ServiceItem } from '../types';

export interface ParsedPriceParts {
  amount: string;
  unit?: string;
}

function parseSingleRate(raw: string, targetCurrency: Currency): ParsedPriceParts {
  let clean = String(raw || '').trim();

  // Normalize fixed dual-currency string such as "$15 / 1,500 TK" -> "$15" or "1,500 TK"
  if (clean.includes('/')) {
    const slashParts = clean.split('/').map((p) => p.trim());
    if (slashParts.length === 2 && !/hour|mo|month|plan/i.test(slashParts[1])) {
      clean = targetCurrency === 'USD' ? slashParts[0] : slashParts[1];
    }
  }

  // Normalize "$25 USD" -> "$25" for concise non-wrapping consistency
  clean = clean.replace(/\s+USD\b/i, '').trim();

  // Extract trailing unit ("/ hour", "per hour", "per month", etc.)
  const slashUnitMatch = clean.match(/^(.+?)\s*(\/\s*[a-zA-Z]+)$/);
  if (slashUnitMatch) {
    return {
      amount: slashUnitMatch[1].replace(/\s*–\s*/g, '–').trim(),
      unit: slashUnitMatch[2].replace(/\s+/g, ' ').trim(),
    };
  }

  const wordUnitMatch = clean.match(/^(.+?)\s+(per\s+[a-zA-Z]+)$/i);
  if (wordUnitMatch) {
    return {
      amount: wordUnitMatch[1].replace(/\s*–\s*/g, '–').trim(),
      unit: wordUnitMatch[2].trim(),
    };
  }

  // Handle "1, 2, 6, 12 Month Plans" cleanly
  if (/month plans?/i.test(clean)) {
    return {
      amount: clean.replace(/\s*Month Plans?/i, ' mo').trim(),
      unit: 'Plans',
    };
  }

  return {
    amount: clean.replace(/\s*–\s*/g, '–').trim(),
  };
}

export function formatServicePrices(
  service: Pick<ServiceItem, 'rateUSD' | 'rateBDT' | 'priceType'>,
  selectedCurrency: Currency
) {
  const usd = parseSingleRate(service.rateUSD, 'USD');
  const bdt = parseSingleRate(service.rateBDT, 'BDT');

  const primary = selectedCurrency === 'USD' ? usd : bdt;
  const secondary = selectedCurrency === 'USD' ? bdt : usd;

  const fallbackUnit =
    primary.unit ||
    (service.priceType === 'fixed'
      ? 'fixed price'
      : service.priceType === 'plan'
      ? 'flexible plans'
      : undefined);

  const secondaryLine =
    service.priceType === 'plan'
      ? 'IPTV subscription tiers'
      : `${secondary.amount}${secondary.unit ? ` ${secondary.unit}` : ''}`;

  return {
    primaryAmount: primary.amount,
    primaryUnit: fallbackUnit,
    secondaryLine,
  };
}

interface PriceDisplayProps {
  service: Pick<ServiceItem, 'rateUSD' | 'rateBDT' | 'priceType'>;
  currency: Currency;
  size?: 'sm' | 'md' | 'lg';
  align?: 'left' | 'right';
}

export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  service,
  currency,
  size = 'md',
  align = 'left',
}) => {
  const { primaryAmount, primaryUnit, secondaryLine } = formatServicePrices(service, currency);

  const amountClass =
    size === 'lg'
      ? 'text-2xl sm:text-3xl font-bold'
      : size === 'sm'
      ? 'text-base font-bold'
      : 'text-xl font-bold';

  return (
    <div className={`min-w-0 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <div className={`flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 ${align === 'right' ? 'justify-end' : ''}`}>
        <span
          className={`font-sans tabular-nums whitespace-nowrap text-[#0F172A] dark:text-[#E8EEF7] ${amountClass}`}
        >
          {primaryAmount}
        </span>
        {primaryUnit && (
          <span className="text-xs sm:text-sm font-normal text-[#475569] dark:text-[#9AA7BD] whitespace-nowrap">
            {primaryUnit}
          </span>
        )}
      </div>
      <div className="text-xs text-[#475569] dark:text-[#9AA7BD] tabular-nums whitespace-nowrap mt-0.5">
        {secondaryLine}
      </div>
    </div>
  );
};
