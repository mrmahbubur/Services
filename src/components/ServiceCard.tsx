import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowRight } from 'lucide-react';
import { Currency, ServiceItem } from '../types';
import { PriceDisplay } from './PriceDisplay';

interface ServiceCardProps {
  service: ServiceItem;
  currency: Currency;
  buyNowLabel?: string;
  requestQuoteLabel?: string;
  detailsLabel?: string;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({
  service,
  currency,
  buyNowLabel = 'Buy Now',
  requestQuoteLabel = 'Request Quote',
  detailsLabel = 'Details',
}) => {
  const isDirectBuy = service.priceType === 'fixed' || service.priceType === 'plan';
  const actionHref =
    service.priceType === 'plan' ? '/iptv' : `/order/${service.serviceId || service.id}`;

  return (
    <article className="mrs-card p-6 flex flex-col justify-between h-full transition-colors hover:border-[#0E7C86]/60 dark:hover:border-[#2CC4CF]/60">
      <div className="space-y-4">
        {/* Category & Turnaround */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#EEF2F6] dark:bg-[#172033] text-[#0E7C86] dark:text-[#2CC4CF] font-medium text-xs sm:text-sm">
            {service.category}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#475569] dark:text-[#9AA7BD] whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{service.typicalTurnaround}</span>
          </span>
        </div>

        {/* Title & 3-line description */}
        <div className="space-y-2">
          <h3 className="font-heading font-semibold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
            {service.name}
          </h3>
          <p className="text-sm text-[#475569] dark:text-[#9AA7BD] leading-relaxed line-clamp-3">
            {service.shortDescription}
          </p>
        </div>

        {/* Price Block */}
        <div className="p-3.5 rounded-[12px] bg-[#EEF2F6]/70 dark:bg-[#172033]/80 border border-[#E2E8F0] dark:border-[#1F2A3D]">
          <PriceDisplay service={service} currency={currency} size="md" />
        </div>
      </div>

      {/* Actions */}
      <div className="pt-5 mt-5 border-t border-[#E2E8F0] dark:border-[#1F2A3D] flex items-center gap-2.5">
        <Link
          to={`/services/${service.slug || service.id}`}
          className="flex-1 min-h-[48px] px-4 rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#FFFFFF] dark:bg-[#111827] hover:bg-[#EEF2F6] dark:hover:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] font-medium text-sm inline-flex items-center justify-center transition-colors"
        >
          {detailsLabel}
        </Link>

        <Link
          to={actionHref}
          className="flex-1 min-h-[48px] px-4 rounded-[12px] bg-[#0E7C86] hover:bg-[#0B656D] dark:bg-[#2CC4CF] dark:hover:bg-[#38D2DD] text-white dark:text-[#0A0F1A] font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <span>{isDirectBuy ? buyNowLabel : requestQuoteLabel}</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
};
