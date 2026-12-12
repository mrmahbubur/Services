import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Grid } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Card } from '../components/ui';

export const NotFoundPage: React.FC = () => {
  const { t } = useApp();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <Card className="max-w-md w-full text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-[12px] bg-[#0E7C86]/10 dark:bg-[#2CC4CF]/10 border border-[#0E7C86]/30 dark:border-[#2CC4CF]/30 text-[#0E7C86] dark:text-[#2CC4CF] flex items-center justify-center">
          <AlertCircle className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="font-mono text-xs font-semibold text-[#475569] dark:text-[#9AA7BD]">HTTP 404</div>
        <h1 className="font-heading font-bold text-2xl text-[#0F172A] dark:text-[#E8EEF7]">
          {t.notFound.title}
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">{t.notFound.description}</p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="mrs-btn-primary px-4 text-sm inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.notFound.backHome}</span>
          </Link>
          <Link
            to="/services"
            className="mrs-btn px-4 border border-[#E2E8F0] dark:border-[#1F2A3D] text-[#0F172A] dark:text-[#E8EEF7] hover:bg-[#EEF2F6] dark:hover:bg-[#172033] font-semibold text-sm inline-flex items-center gap-2"
          >
            <Grid className="w-4 h-4" aria-hidden="true" />
            <span>{t.notFound.browseServices}</span>
          </Link>
        </div>
      </Card>
    </div>
  );
};
