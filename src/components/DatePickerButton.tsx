import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatTanggalId } from '../utils/exportUtils';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

interface DatePickerButtonProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  onFilterByDate?: (isoDate: string) => void;
  reportDates?: Set<string>;
}

function toIsoDate(year: number, monthIdx: number, day: number): string {
  return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const DatePickerButton: React.FC<DatePickerButtonProps> = ({
  value,
  onChange,
  onFilterByDate,
  reportDates,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsedValue = useMemo(() => {
    const parts = value.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      return { year: parts[0], monthIdx: parts[1] - 1, day: parts[2] };
    }
    const now = new Date();
    return {
      year: now.getFullYear(),
      monthIdx: now.getMonth(),
      day: now.getDate(),
    };
  }, [value]);

  const [viewYear, setViewYear] = useState(parsedValue.year);
  const [viewMonth, setViewMonth] = useState(parsedValue.monthIdx);

  useEffect(() => {
    if (open) {
      setViewYear(parsedValue.year);
      setViewMonth(parsedValue.monthIdx);
    }
  }, [open, parsedValue.year, parsedValue.monthIdx]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const todayIso = useMemo(() => {
    const now = new Date();
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    const start = Math.min(current - 4, viewYear - 1);
    const end = Math.max(current + 2, viewYear + 1);
    const list: number[] = [];
    for (let y = end; y >= start; y--) list.push(y);
    return list;
  }, [viewYear]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Pilih tanggal, bulan, dan tahun"
        className="h-10 px-4 rounded-full border border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50 transition-colors inline-flex items-center gap-2.5 text-sm font-semibold text-slate-700 cursor-pointer whitespace-nowrap shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
      >
        <Calendar className="w-[18px] h-[18px] text-[#f97316] shrink-0" strokeWidth={2.2} />
        <span className="tabular-nums tracking-[-0.01em]">{formatTanggalId(value)}</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Kalender pilih tanggal"
          className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-3.5 z-50"
        >
          {/* Month & Year Controls */}
          <div className="flex items-center justify-between gap-1.5 mb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Bulan sebelumnya"
              className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 flex-1 justify-center">
              <select
                aria-label="Pilih bulan"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="h-7 px-1.5 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-700 cursor-pointer"
              >
                {MONTH_NAMES.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                aria-label="Pilih tahun"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="h-7 px-1.5 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-800 tabular-nums focus:outline-none focus:border-emerald-700 cursor-pointer"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Bulan berikutnya"
              className="w-7 h-7 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-0.5 mb-1">
            {DAY_HEADERS.map((d) => (
              <div
                key={d}
                className="text-center text-[11px] font-medium text-slate-400 py-1"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-0.5">
            {calendarCells.map((day, i) => {
              if (day === null) {
                return <div key={`empty-${i}`} className="h-8" />;
              }
              const cellIso = toIsoDate(viewYear, viewMonth, day);
              const isSelected = cellIso === value;
              const isToday = cellIso === todayIso;
              const hasReport = reportDates?.has(cellIso) ?? false;

              return (
                <button
                  key={cellIso}
                  type="button"
                  onClick={() => {
                    onChange(cellIso);
                    setOpen(false);
                  }}
                  className={`h-8 rounded-lg text-xs font-medium tabular-nums relative flex items-center justify-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-orange-500 text-white font-semibold'
                      : isToday
                        ? 'bg-orange-50 text-orange-700 font-semibold border border-orange-200'
                        : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{day}</span>
                  {hasReport && (
                    <span
                      className={`w-1 h-1 rounded-full absolute bottom-1 ${
                        isSelected ? 'bg-white' : 'bg-emerald-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Actions */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 cursor-pointer whitespace-nowrap"
            >
              Hari Ini
            </button>

            {onFilterByDate && (
              <button
                type="button"
                onClick={() => {
                  onFilterByDate(value);
                  setOpen(false);
                }}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-900 cursor-pointer whitespace-nowrap"
              >
                Cari Laporan Tgl Ini
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
