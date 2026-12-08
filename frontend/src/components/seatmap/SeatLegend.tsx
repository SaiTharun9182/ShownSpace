import React from 'react';

export const SeatLegend: React.FC = () => {
  return (
    <div className="flex items-center justify-center gap-4 sm:gap-6 py-3 px-4 bg-[#0f1117]/80 rounded-2xl border border-[#f4c86d]/20 text-xs text-[#f5ead9] flex-wrap">
      
      {/* Available */}
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-md border-2 border-[#f4c86d]/35 bg-[#171a22]" />
        <span>Available</span>
      </div>

      {/* Selected */}
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-md bg-[#f4c86d] border-2 border-[#f7d98a] shadow-md shadow-[#f4c86d]/20" />
        <span className="font-semibold text-[#f7d98a]">Selected</span>
      </div>

      {/* Sold */}
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-md bg-[#2d3039]/70 border border-[#f4c86d]/15 opacity-40 cursor-not-allowed" />
        <span className="text-slate-500">Sold / Reserved</span>
      </div>

      <div className="h-4 w-px bg-[#f4c86d]/20 hidden sm:block" />

      {/* Tiers */}
      <div className="flex items-center gap-3 text-[11px] text-[#f5ead9] font-medium">
        <span className="text-[#f7d98a] font-bold">Recliner: ₹450</span>
        <span className="text-[#8ad7ff] font-bold">Prime: ₹280</span>
        <span className="text-[#d9d0c2] font-bold">Classic: ₹180</span>
      </div>

    </div>
  );
};
