import React from 'react';
import { Calendar } from 'lucide-react';

interface DatePickerBarProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export const DatePickerBar: React.FC<DatePickerBarProps> = ({
  selectedDate,
  onSelectDate,
}) => {
  // Generate 7 days starting from today
  const dates = React.useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const isoStr = d.toISOString().split('T')[0];
      const dayName = i === 0 ? 'TODAY' : i === 1 ? 'TOM' : d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
      const dayNum = d.getDate();
      const monthName = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
      list.push({ isoStr, dayName, dayNum, monthName });
    }
    return list;
  }, []);

  return (
    <div className="flex items-center gap-2 overflow-x-auto py-3 pb-4 scrollbar-none">
      <div className="flex items-center gap-1.5 pr-2 border-r border-slate-800 text-slate-400 font-semibold text-xs">
        <Calendar className="w-4 h-4 text-rose-500" />
        <span>Dates</span>
      </div>

      <div className="flex items-center gap-2">
        {dates.map((item) => {
          const isSelected = selectedDate === item.isoStr;
          return (
            <button
              key={item.isoStr}
              onClick={() => onSelectDate(item.isoStr)}
              className={`flex flex-col items-center justify-center min-w-[62px] px-3 py-2 rounded-2xl border transition-all duration-200 ${
                isSelected
                  ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-950/50 scale-105'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-slate-700'
              }`}
            >
              <span className={`text-[10px] font-bold tracking-wider ${isSelected ? 'text-rose-100' : 'text-slate-400'}`}>
                {item.dayName}
              </span>
              <span className="text-base font-extrabold leading-none my-0.5">
                {item.dayNum}
              </span>
              <span className={`text-[10px] font-medium ${isSelected ? 'text-rose-200' : 'text-slate-400'}`}>
                {item.monthName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
