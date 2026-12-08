import React from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { useAppStore } from '../../store/appStore';

export function ViewToggle() {
  const { viewMode, setViewMode } = useAppStore();

  return (
    <div className="flex items-center p-1 bg-white border border-border/80 rounded-xl shadow-xs">
      <button
        type="button"
        onClick={() => setViewMode('grid')}
        className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
          viewMode === 'grid'
            ? 'bg-primary-50 text-primary shadow-xs font-bold'
            : 'text-brandText-secondary hover:text-brandText'
        }`}
        aria-label="Grid view"
        title="Grid view"
      >
        <LayoutGrid className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => setViewMode('list')}
        className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
          viewMode === 'list'
            ? 'bg-primary-50 text-primary shadow-xs font-bold'
            : 'text-brandText-secondary hover:text-brandText'
        }`}
        aria-label="List view"
        title="List view"
      >
        <List className="w-4 h-4" />
      </button>
    </div>
  );
}
