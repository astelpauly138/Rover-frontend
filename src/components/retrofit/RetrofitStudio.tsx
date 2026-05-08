import { useState, useMemo } from 'react';
import { Wrench } from 'lucide-react';
import { computeReadiness, type BOMItem } from '../../data/retrofit';

// User-uploaded BOM items live in Supabase (`bom_items` table), keyed to
// `auth.uid()`. Until the upload flow is wired, this list stays empty.
const mockBOMData: BOMItem[] = [];
import { PartLookup } from './PartLookup';
import { BOMUpload } from './BOMUpload';
import { BOMReviewTable } from './BOMReviewTable';
import { ComparisonCard } from './ComparisonCard';
import { ReadinessScore } from './ReadinessScore';
import { WiringComparisonTable } from './WiringComparisonTable';
import { ROIMetrics } from './ROIMetrics';
import { EngineerNote } from './EngineerNote';
import { RetrofitChatBubble } from './RetrofitChatBubble';
import { LogicConverterComingSoon } from './LogicConverterComingSoon';

export function RetrofitStudio() {
  const [uploaded, setUploaded] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [singlePartMode, setSinglePartMode] = useState(false);

  const handleUploadComplete = () => {
    setUploaded(true);
    setSinglePartMode(false);
    const firstDiscontinued = mockBOMData.find(
      (i) => i.lifecycle === 'discontinued' && i.recommendedPartNumber,
    );
    if (firstDiscontinued) setSelectedItemId(firstDiscontinued.id);
  };

  const handlePartFound = (item: BOMItem) => {
    setSinglePartMode(true);
    setSelectedItemId(item.id);
    // Collapse the batch table when using single-part mode so focus stays on the analysis
    setUploaded(false);
  };

  const handlePartMissing = () => {
    // Keep current state; the PartLookup shows its own not-found message.
  };

  const selectedItem = useMemo(
    () => mockBOMData.find((i) => i.id === selectedItemId) ?? null,
    [selectedItemId],
  );

  const readiness = useMemo(
    () => (selectedItem ? computeReadiness(selectedItem) : null),
    [selectedItem],
  );

  const showAnalysis =
    selectedItem && selectedItem.newPhysical && selectedItem.roi && selectedItem.engineerNote;

  return (
    <div className="px-6 py-3">
      {/* Page Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-rover-accent/10 flex items-center justify-center">
            <Wrench size={17} className="text-rover-accent" />
          </div>
          <div>
            <h1 className="text-[18px] font-semibold tracking-tight" style={{ color: 'var(--rover-text)' }}>
              Retrofit Studio
            </h1>
            <p className="text-[12px]" style={{ color: 'var(--rover-text-tertiary)' }}>
              Analyze a single part instantly or upload a BOM · lifecycle · replacements · ROI
            </p>
          </div>
        </div>
      </div>

      {/* Main layout: left content + right chat */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-start">
        {/* Left content column */}
        <div className="space-y-4 min-w-0">
          {/* Primary: Part number lookup */}
          <PartLookup onPartFound={handlePartFound} onPartMissing={handlePartMissing} />

          {/* Divider with "or" */}
          {!showAnalysis && (
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px" style={{ background: 'var(--rover-glass-border)' }} />
              <span
                className="text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: 'var(--rover-text-tertiary)' }}
              >
                or upload a full BOM
              </span>
              <div className="flex-1 h-px" style={{ background: 'var(--rover-glass-border)' }} />
            </div>
          )}

          {/* Secondary: bulk BOM upload (always available) */}
          <BOMUpload
            onUploadComplete={handleUploadComplete}
            uploadedFileName={uploaded ? 'plant_line_b_bom_2025.xlsx' : null}
          />

          {/* Review table — shown after BOM upload */}
          {uploaded && !singlePartMode && (
            <BOMReviewTable
              items={mockBOMData}
              onQuickView={(item) => setSelectedItemId(item.id)}
              selectedId={selectedItemId}
            />
          )}

          {/* Single-part analysis pulled into the flow */}
          {showAnalysis && selectedItem && (
            <>
              {readiness && <ReadinessScore readiness={readiness} />}
              <ComparisonCard item={selectedItem} />
              {selectedItem.oldWiring && selectedItem.newWiring && (
                <WiringComparisonTable item={selectedItem} />
              )}
              {selectedItem.roi && (
                <ROIMetrics roi={selectedItem.roi} quantity={selectedItem.quantity} />
              )}
              {selectedItem.engineerNote && (
                <EngineerNote
                  note={selectedItem.engineerNote}
                  confidence={selectedItem.confidence}
                />
              )}
            </>
          )}

          {/* Logic Converter always visible */}
          <LogicConverterComingSoon />
        </div>

        {/* Right: context-locked chat */}
        <div
          className="lg:sticky lg:top-[80px]"
          style={{ height: 'calc(100vh - 100px)' }}
        >
          <RetrofitChatBubble activeItem={selectedItem} />
        </div>
      </div>
    </div>
  );
}
