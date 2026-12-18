import { ArrowRight, FileSpreadsheet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui/EmptyState';
import { QuickRoadmapBuilder } from '@/features/import/QuickRoadmapBuilder';

interface FirstRunImportCardProps {
  areaTitle: string;
  areaDescription: string;
}

export function FirstRunImportCard({
  areaTitle,
  areaDescription,
}: FirstRunImportCardProps) {
  return (
    <div className="space-y-6">
      <QuickRoadmapBuilder compact />

      <EmptyState
        icon={FileSpreadsheet}
        title={`Import your canonical workbook to unlock ${areaTitle}`}
        description={`${areaDescription} Or import your custom Ascend_Roadmap_Import_v1.xlsx workbook anytime without any invented metrics.`}
        action={
          <Link
            to="/settings#import"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] no-underline hover:bg-[var(--bg-hover)]"
          >
            Go to Workbook Importer (.xlsx)
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        }
      />
    </div>
  );
}
