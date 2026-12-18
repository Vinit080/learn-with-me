import { ArrowRight, FileSpreadsheet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui/EmptyState';

interface FirstRunImportCardProps {
  areaTitle: string;
  areaDescription: string;
}

export function FirstRunImportCard({
  areaTitle,
  areaDescription,
}: FirstRunImportCardProps) {
  return (
    <EmptyState
      icon={FileSpreadsheet}
      title={`Import your canonical workbook to unlock ${areaTitle}`}
      description={`${areaDescription} Ascend never shows invented analytics or hardcoded schedules before your canonical Ascend_Roadmap_Import_v1.xlsx is validated and imported locally.`}
      action={
        <Link
          to="/settings#import"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-jade)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-jade-fg)] no-underline hover:opacity-95"
        >
          Go to Workbook Importer
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      }
    />
  );
}
