import { ArrowRight, FileSpreadsheet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PlacementCard } from '@/features/journey/PlacementCard';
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
      <PlacementCard />
      <details>
        <summary className="mb-3 cursor-pointer text-sm font-semibold">Build a custom plan for another role or start date</summary>
        <QuickRoadmapBuilder compact />
      </details>

      <EmptyState
        icon={FileSpreadsheet}
        title={`Import your canonical workbook for ${areaTitle}`}
        description={`${areaDescription}`}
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
