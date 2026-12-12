/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { DailyLog, PrayerId, PrayerStatus } from '../types';
import { PRAYERS, ARABIC_DAYS } from '../constants';
import {
  createEmptyDailyLog,
  getTrailingDates,
  getFormattedGregorianDate
} from '../utils';
import {
  LayoutGrid,
  Users,
  Check,
  Clock,
  X,
  BookOpen,
  Sparkles,
  Plus,
  Minus,
  RotateCcw,
  Eraser
} from 'lucide-react';

interface WidgetsDashboardProps {
  logs: Record<string, DailyLog>;
  todayStr: string;
  onUpdateLog: (updatedLog: DailyLog) => void;
}

type ExtraKey = keyof DailyLog['extraprayers'];

interface ExtraHabitMeta {
  key: ExtraKey;
  title: string;
  group: 'nawafil' | 'adhkar';
}

const ALL_LOGGABLE_EXTRAS: ExtraHabitMeta[] = [
  { key: 'fajrNafl', title: 'نافلة الفجر', group: 'nawafil' },
  { key: 'dhuhrNafl', title: 'نوافل الظهر', group: 'nawafil' },
  { key: 'maghribNafl', title: 'نافلة المغرب', group: 'nawafil' },
  { key: 'shaf', title: 'الشفع', group: 'nawafil' },
  { key: 'witr', title: 'الوتر', group: 'nawafil' },
  { key: 'duha', title: 'صلاة الضحى', group: 'adhkar' },
  { key: 'qiyam', title: 'قيام الليل', group: 'adhkar' },
  { key: 'adhkarMorning', title: 'أذكار الصباح', group: 'adhkar' },
  { key: 'adhkarEvening', title: 'أذكار المساء', group: 'adhkar' }
];

interface PopoverCoords {
  top: number;
  left: number;
}

function getSafeLogForDate(logs: Record<string, DailyLog>, dateStr: string): DailyLog {
  const existing = logs[dateStr];
  const base = createEmptyDailyLog(dateStr);
  if (!existing) return base;
  return {
    ...base,
    ...existing,
    prayers: {
      ...base.prayers,
      ...(existing.prayers || {})
    },
    extraprayers: {
      ...base.extraprayers,
      ...(existing.extraprayers || {})
    }
  };
}

function getClampedPopoverCoords(rect: DOMRect, panelWidth = 260, panelHeight = 250): PopoverCoords {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

  let left = rect.left + rect.width / 2 - panelWidth / 2;
  left = Math.max(12, Math.min(left, vw - panelWidth - 12));

  let top = rect.bottom + 8;
  if (top + panelHeight > vh - 12) {
    top = Math.max(12, rect.top - panelHeight - 8);
  }

  return { top, left };
}

function formatShortDayHeader(dateStr: string): { dayNum: string; dayChar: string; monthDay: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayName = ARABIC_DAYS[dt.getDay()] || '';
  const shortDay = dayName.replace('ال', '').slice(0, 3);
  return {
    dayNum: String(d),
    dayChar: shortDay,
    monthDay: `${d}/${m}`
  };
}

export default function WidgetsDashboard({ logs, todayStr, onUpdateLog }: WidgetsDashboardProps) {
  const [timeframe, setTimeframe] = useState<7 | 14 | 30>(14);
  const [editingPrayerCell, setEditingPrayerCell] = useState<{
    prayerId: PrayerId;
    arabicName: string;
    dateStr: string;
    coords: PopoverCoords;
  } | null>(null);
  const [editingQuranCell, setEditingQuranCell] = useState<{
    dateStr: string;
    coords: PopoverCoords;
  } | null>(null);

  // Close popovers on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingPrayerCell(null);
        setEditingQuranCell(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Ordered newest (today) -> oldest so most recent days sit closest to sticky labels on the right in RTL
  const datesDescending = useMemo(() => {
    return getTrailingDates(timeframe, todayStr).reverse();
  }, [timeframe, todayStr]);

  // Quran current bookmark from localStorage
  const quranBookmarkIdx = useMemo(() => {
    const saved = localStorage.getItem('salaat_tracker_quran_rub_v1');
    const parsed = saved ? parseInt(saved, 10) : 0;
    return Number.isFinite(parsed) && parsed >= 0 && parsed < 240 ? parsed : 0;
  }, [logs]);
  const bookmarkHizb = Math.floor(quranBookmarkIdx / 4) + 1;
  const bookmarkRub = (quranBookmarkIdx % 4) + 1;

  // Total Quran quarters across selected timeframe and all time
  const quranRangeTotal = useMemo(() => {
    return datesDescending.reduce((sum, dateStr) => sum + (logs[dateStr]?.quranPages || 0), 0);
  }, [datesDescending, logs]);

  const quranAllTimeTotal = useMemo(() => {
    return Object.values(logs).reduce((sum, item) => sum + (item.quranPages || 0), 0);
  }, [logs]);

  const handleSetPrayerStatus = (prayerId: PrayerId, dateStr: string, status: PrayerStatus) => {
    const safeLog = getSafeLogForDate(logs, dateStr);
    const currentStatus = safeLog.prayers[prayerId] || PrayerStatus.NOT_LOGGED;
    const nextStatus = currentStatus === status ? PrayerStatus.NOT_LOGGED : status;

    onUpdateLog({
      ...safeLog,
      prayers: {
        ...safeLog.prayers,
        [prayerId]: nextStatus
      }
    });
    setEditingPrayerCell(null);
  };

  const handleClearPrayerStatus = (prayerId: PrayerId, dateStr: string) => {
    const safeLog = getSafeLogForDate(logs, dateStr);
    onUpdateLog({
      ...safeLog,
      prayers: {
        ...safeLog.prayers,
        [prayerId]: PrayerStatus.NOT_LOGGED
      }
    });
    setEditingPrayerCell(null);
  };

  const handleAdjustQuranQuarters = (dateStr: string, delta: number | 'reset') => {
    const safeLog = getSafeLogForDate(logs, dateStr);
    const currentVal = safeLog.quranPages || 0;
    const nextVal = delta === 'reset' ? 0 : Math.max(0, currentVal + delta);

    onUpdateLog({
      ...safeLog,
      quranPages: nextVal
    });
  };

  const handleToggleExtraHabit = (key: ExtraKey, dateStr: string) => {
    const safeLog = getSafeLogForDate(logs, dateStr);
    onUpdateLog({
      ...safeLog,
      extraprayers: {
        ...safeLog.extraprayers,
        [key]: !safeLog.extraprayers[key]
      }
    });
  };

  const getPrayerStatusLabel = (status: PrayerStatus): string => {
    switch (status) {
      case PrayerStatus.CONGREGATION:
        return 'جماعة بالمسجد';
      case PrayerStatus.ON_TIME:
        return 'في وقتها';
      case PrayerStatus.LATE:
        return 'متأخر / قضاء';
      case PrayerStatus.NONE:
        return 'غير مؤداة';
      case PrayerStatus.DONT_REMEMBER:
        return 'لا أتذكر (الوقت/الجماعة/الأداء)';
      default:
        return 'غير مسجلة';
    }
  };

  const renderPrayerCellContent = (status: PrayerStatus) => {
    switch (status) {
      case PrayerStatus.CONGREGATION:
        return <Users className="w-3.5 h-3.5" />;
      case PrayerStatus.ON_TIME:
        return <Check className="w-3.5 h-3.5 stroke-[2.5]" />;
      case PrayerStatus.LATE:
        return <Clock className="w-3.5 h-3.5" />;
      case PrayerStatus.NONE:
        return <X className="w-3.5 h-3.5 stroke-[2.5]" />;
      case PrayerStatus.DONT_REMEMBER:
        return <span className="font-mono font-black text-xs leading-none">—</span>;
      default:
        return <span className="text-[10px] opacity-35 font-mono">·</span>;
    }
  };

  const getPrayerCellClasses = (status: PrayerStatus) => {
    switch (status) {
      case PrayerStatus.CONGREGATION:
        return 'bg-[#2D4F1E] border-[#2D4F1E] text-white hover:brightness-110';
      case PrayerStatus.ON_TIME:
        return 'bg-emerald-500 dark:bg-emerald-600 border-emerald-600 dark:border-emerald-500 text-white hover:brightness-110';
      case PrayerStatus.LATE:
        return 'bg-[#D4AF37] border-[#D4AF37] text-white hover:brightness-110';
      case PrayerStatus.NONE:
        return 'bg-rose-600 dark:bg-rose-700 border-rose-600 dark:border-rose-500 text-white hover:brightness-110';
      case PrayerStatus.DONT_REMEMBER:
        return 'bg-amber-100/80 dark:bg-amber-950/60 border-amber-400 dark:border-amber-600 text-amber-900 dark:text-amber-200 hover:bg-amber-200/80';
      default:
        return 'bg-[#FDFBF7] dark:bg-[#19221c] border-[#E5E2D9] dark:border-[#243327] text-gray-400 hover:border-[#2D4F1E] dark:hover:border-[#4da638]';
    }
  };

  return (
    <div className="space-y-6">

      {/* Top Header & Timeframe Control Bar */}
      <div className="bg-white rounded-none border border-[#E5E2D9] p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1 text-right">
          <h2 className="text-base sm:text-lg font-bold text-[#2D4F1E] dark:text-[#4da638] font-serif flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span>بطاقات الأداء اليومي</span>
          </h2>
          <p className="text-[11px] text-gray-500 font-sans">
            متابعة تفصيلية لكل صلاة ولكل ورد قابل للتسجيل يومياً — انقر على أي مربع لتعديله أو إلغائه مباشرة.
          </p>
        </div>

        {/* Selectable 7 / 14 / 30 Days Toggle */}
        <div className="flex items-center gap-1 bg-gray-50 dark:bg-[#19221c] p-1 border border-[#E5E2D9] dark:border-[#243327] self-start sm:self-auto shrink-0">
          {([7, 14, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => {
                setTimeframe(days);
                setEditingPrayerCell(null);
                setEditingQuranCell(null);
              }}
              className={`px-3 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap font-sans ${
                timeframe === days
                  ? 'bg-[#2D4F1E] text-white'
                  : 'text-gray-500 hover:text-[#1A1A1A] dark:hover:text-[#ece8df]'
              }`}
            >
              آخر {days === 7 ? '٧ أيام' : days === 14 ? '١٤ يوم' : '٣٠ يوم'}
            </button>
          ))}
        </div>
      </div>

      {/* WIDGET 1: Prayer-by-Prayer × Day Matrix */}
      <section className="bg-white rounded-none border border-[#E5E2D9] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-[#E5E2D9] pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#2D4F1E] dark:text-[#4da638] font-serif">
              مصفوفة الصلوات الخمس حسب اليوم
            </h3>
            <p className="text-[11px] text-gray-500 font-sans mt-0.5">
              رصد كل فرض على حدة لمعرفة أي صلاة تُؤدى في جماعة أو في وقتها أو تتأخر أو تفوتك.
            </p>
          </div>

          {/* Explicit Icon + Color + Text Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[10px] sm:text-xs font-sans">
            <span className="flex items-center gap-1 text-gray-600">
              <span className="w-4 h-4 bg-[#2D4F1E] text-white inline-flex items-center justify-center">
                <Users className="w-2.5 h-2.5" />
              </span>
              جماعة
            </span>
            <span className="flex items-center gap-1 text-gray-600">
              <span className="w-4 h-4 bg-emerald-500 text-white inline-flex items-center justify-center">
                <Check className="w-2.5 h-2.5" />
              </span>
              في وقتها
            </span>
            <span className="flex items-center gap-1 text-gray-600">
              <span className="w-4 h-4 bg-[#D4AF37] text-white inline-flex items-center justify-center">
                <Clock className="w-2.5 h-2.5" />
              </span>
              متأخر
            </span>
            <span className="flex items-center gap-1 text-gray-600">
              <span className="w-4 h-4 bg-rose-600 text-white inline-flex items-center justify-center">
                <X className="w-2.5 h-2.5" />
              </span>
              غير مؤداة
            </span>
            <span
              className="flex items-center gap-1 text-gray-600"
              title="لا أتذكر إن صليتها في وقتها أو في جماعة أو لم أصلّها"
            >
              <span className="w-4 h-4 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-400 dark:border-amber-600 text-amber-900 dark:text-amber-200 inline-flex items-center justify-center font-mono font-black text-[10px]">
                —
              </span>
              لا أتذكر
            </span>
            <span className="flex items-center gap-1 text-gray-500">
              <span className="w-4 h-4 bg-[#FDFBF7] dark:bg-[#19221c] border border-[#E5E2D9] dark:border-[#243327] text-gray-400 inline-flex items-center justify-center font-mono text-[10px]">
                ·
              </span>
              غير مسجلة
            </span>
          </div>
        </div>

        {/* Horizontal Scrollable Matrix with Sticky Prayer Label Column */}
        <div className="overflow-x-auto pb-1">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr>
                <th className="sticky right-0 z-10 bg-white dark:bg-[#141b16] border-b border-[#E5E2D9] dark:border-[#243327] py-2 pl-3 pr-1 text-xs font-bold text-[#2D4F1E] dark:text-[#4da638] font-serif min-w-[96px] whitespace-nowrap">
                  الصلاة
                </th>
                {datesDescending.map((dateStr) => {
                  const { dayNum, dayChar, monthDay } = formatShortDayHeader(dateStr);
                  const isToday = dateStr === todayStr;
                  return (
                    <th
                      key={dateStr}
                      className={`border-b border-[#E5E2D9] dark:border-[#243327] py-1.5 px-1 text-center font-mono tabular-nums min-w-[36px] ${
                        isToday ? 'bg-[#2D4F1E]/8 dark:bg-[#4da638]/15' : ''
                      }`}
                      title={getFormattedGregorianDate(dateStr)}
                    >
                      <div className={`text-[10px] font-bold leading-tight ${isToday ? 'text-[#2D4F1E] dark:text-[#4da638]' : 'text-[#1A1A1A]'}`}>
                        {dayNum}
                      </div>
                      <div className="text-[8px] font-sans text-gray-400 leading-tight whitespace-nowrap">
                        {isToday ? 'اليوم' : dayChar}
                      </div>
                      <span className="sr-only">{monthDay}</span>
                    </th>
                  );
                })}
                <th className="border-b border-[#E5E2D9] dark:border-[#243327] py-2 px-2 text-center text-[10px] font-bold text-gray-500 font-sans whitespace-nowrap min-w-[64px]">
                  الأداء
                </th>
              </tr>
            </thead>
            <tbody>
              {PRAYERS.map((prayer) => {
                // Count how many days in range were performed (Jamaah, On Time, or Late)
                let performedCount = 0;
                let onTimeOrJamaahCount = 0;
                datesDescending.forEach((d) => {
                  const s = logs[d]?.prayers?.[prayer.id] || PrayerStatus.NOT_LOGGED;
                  if (
                    s === PrayerStatus.CONGREGATION ||
                    s === PrayerStatus.ON_TIME ||
                    s === PrayerStatus.LATE
                  ) {
                    performedCount++;
                  }
                  if (s === PrayerStatus.CONGREGATION || s === PrayerStatus.ON_TIME) {
                    onTimeOrJamaahCount++;
                  }
                });
                const ratePct = Math.round((performedCount / timeframe) * 100);

                return (
                  <tr key={prayer.id} className="group">
                    <td className="sticky right-0 z-10 bg-white dark:bg-[#141b16] border-b border-[#E5E2D9] dark:border-[#243327] py-2 pl-3 pr-1 whitespace-nowrap">
                      <div className="text-xs sm:text-sm font-bold text-[#1A1A1A] font-serif">
                        {prayer.arabicName}
                      </div>
                      <div className="text-[9px] text-gray-400 font-mono tabular-nums">
                        في وقتها: {onTimeOrJamaahCount}/{timeframe}
                      </div>
                    </td>

                    {datesDescending.map((dateStr) => {
                      const status = logs[dateStr]?.prayers?.[prayer.id] || PrayerStatus.NOT_LOGGED;
                      const isEditing =
                        editingPrayerCell?.prayerId === prayer.id &&
                        editingPrayerCell?.dateStr === dateStr;

                      return (
                        <td
                          key={dateStr}
                          className={`border-b border-[#E5E2D9] dark:border-[#243327] p-1 text-center ${
                            dateStr === todayStr ? 'bg-[#2D4F1E]/4 dark:bg-[#4da638]/8' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              const coords = getClampedPopoverCoords(
                                e.currentTarget.getBoundingClientRect(),
                                264,
                                248
                              );
                              setEditingQuranCell(null);
                              setEditingPrayerCell({
                                prayerId: prayer.id,
                                arabicName: prayer.arabicName,
                                dateStr,
                                coords
                              });
                            }}
                            title={`${prayer.arabicName} (${getFormattedGregorianDate(dateStr)}): ${getPrayerStatusLabel(status)} — انقر للتعديل`}
                            className={`w-8 h-8 mx-auto border flex items-center justify-center transition-all cursor-pointer active:scale-95 ${getPrayerCellClasses(status)} ${
                              isEditing ? 'ring-2 ring-[#D4AF37]' : ''
                            }`}
                          >
                            {renderPrayerCellContent(status)}
                          </button>
                        </td>
                      );
                    })}

                    <td className="border-b border-[#E5E2D9] dark:border-[#243327] py-2 px-2 text-center font-mono tabular-nums">
                      <span className="text-xs font-bold text-[#2D4F1E] dark:text-[#4da638]">
                        {ratePct}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* WIDGET 2: Quarters of Quran Read */}
      <section className="bg-white rounded-none border border-[#E5E2D9] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E5E2D9] pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#2D4F1E] dark:text-[#4da638] font-serif flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#D4AF37]" />
              <span>بطاقة أرباع القرآن الكريم المقروءة</span>
            </h3>
            <p className="text-[11px] text-gray-500 font-sans mt-0.5">
              انقر على أي يوم لتعديل عدد الأرباع المقروءة فيه مباشرة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-sans">
            <div>
              <span className="text-gray-500">في الفترة: </span>
              <strong className="font-mono tabular-nums text-[#2D4F1E] dark:text-[#4da638]">
                {quranRangeTotal} ربع
              </strong>
            </div>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <div>
              <span className="text-gray-500">الإجمالي الكلي: </span>
              <strong className="font-mono tabular-nums text-[#D4AF37]">
                {quranAllTimeTotal} ربع
              </strong>
            </div>
            <span className="text-gray-300" aria-hidden="true">|</span>
            <div>
              <span className="text-gray-500">الموضع الحالي: </span>
              <strong className="font-serif text-[#1A1A1A]">
                الحزب {bookmarkHizb} · الربع {bookmarkRub}
              </strong>
            </div>
          </div>
        </div>

        {/* Daily Quran Quarters Strip */}
        <div
          className={`grid gap-1.5 ${
            timeframe === 30 ? 'grid-cols-5 sm:grid-cols-10' : 'grid-cols-7'
          }`}
        >
          {datesDescending.map((dateStr) => {
            const count = logs[dateStr]?.quranPages || 0;
            const { dayNum, dayChar } = formatShortDayHeader(dateStr);
            const isToday = dateStr === todayStr;
            const isEditing = editingQuranCell?.dateStr === dateStr;

            let boxStyle =
              'bg-[#FDFBF7] dark:bg-[#19221c] border-[#E5E2D9] dark:border-[#243327] text-gray-500 hover:border-[#2D4F1E]';
            if (count >= 4) {
              boxStyle = 'bg-[#2D4F1E] border-[#2D4F1E] text-white';
            } else if (count >= 2) {
              boxStyle =
                'bg-[#2D4F1E]/20 dark:bg-[#4da638]/30 border-[#2D4F1E]/40 dark:border-[#4da638]/50 text-[#2D4F1E] dark:text-[#ece8df]';
            } else if (count === 1) {
              boxStyle =
                'bg-[#D4AF37]/15 dark:bg-[#dfbe5b]/20 border-[#D4AF37]/50 text-[#9c7d1c] dark:text-[#dfbe5b]';
            }

            return (
              <button
                key={dateStr}
                type="button"
                onClick={(e) => {
                  const coords = getClampedPopoverCoords(
                    e.currentTarget.getBoundingClientRect(),
                    220,
                    156
                  );
                  setEditingPrayerCell(null);
                  setEditingQuranCell({ dateStr, coords });
                }}
                title={`${getFormattedGregorianDate(dateStr)}: ${count} ربع مقروء — انقر للتعديل`}
                className={`p-1.5 border flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${boxStyle} ${
                  isEditing ? 'ring-2 ring-[#D4AF37]' : ''
                }`}
              >
                <span className="text-[9px] opacity-75 font-sans leading-none">
                  {isToday ? 'اليوم' : `${dayNum} ${dayChar}`}
                </span>
                <span className="text-sm font-extrabold font-mono tabular-nums mt-1 leading-none">
                  {count}
                </span>
                <span className="text-[8px] opacity-70 font-sans mt-0.5 leading-none">ربع</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* WIDGET 3: All Loggable Nawafil, Sunnah & Adhkar Matrix */}
      <section className="bg-white rounded-none border border-[#E5E2D9] p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E5E2D9] pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#2D4F1E] dark:text-[#4da638] font-serif flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>بطاقات النوافل والسنن والأذكار اليومية</span>
            </h3>
            <p className="text-[11px] text-gray-500 font-sans mt-0.5">
              اضغط مباشرة على أي يوم لتسجيل أو إلغاء أي نافلة أو ذكر على الفور.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[10px] sm:text-xs font-sans text-gray-500">
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 bg-[#2D4F1E] text-white inline-flex items-center justify-center">
                <Check className="w-2.5 h-2.5" />
              </span>
              مُؤدّى
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 bg-[#FDFBF7] dark:bg-[#19221c] border border-[#E5E2D9] dark:border-[#243327] inline-block" />
              غير مُسجّل
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr>
                <th className="sticky right-0 z-10 bg-white dark:bg-[#141b16] border-b border-[#E5E2D9] dark:border-[#243327] py-2 pl-3 pr-1 text-xs font-bold text-[#2D4F1E] dark:text-[#4da638] font-serif min-w-[115px] whitespace-nowrap">
                  العبادة / الورد
                </th>
                {datesDescending.map((dateStr) => {
                  const { dayNum } = formatShortDayHeader(dateStr);
                  const isToday = dateStr === todayStr;
                  return (
                    <th
                      key={dateStr}
                      className={`border-b border-[#E5E2D9] dark:border-[#243327] py-1.5 px-1 text-center text-[10px] font-mono tabular-nums min-w-[32px] ${
                        isToday ? 'text-[#2D4F1E] dark:text-[#4da638] font-bold bg-[#2D4F1E]/8 dark:bg-[#4da638]/15' : 'text-gray-500'
                      }`}
                      title={getFormattedGregorianDate(dateStr)}
                    >
                      {isToday ? 'اليوم' : dayNum}
                    </th>
                  );
                })}
                <th className="border-b border-[#E5E2D9] dark:border-[#243327] py-2 px-2 text-center text-[10px] font-bold text-gray-500 font-sans whitespace-nowrap min-w-[64px]">
                  الالتزام
                </th>
              </tr>
            </thead>
            <tbody>
              {ALL_LOGGABLE_EXTRAS.map((habit) => {
                const completedCount = datesDescending.filter(
                  (d) => Boolean(logs[d]?.extraprayers?.[habit.key])
                ).length;
                const pct = Math.round((completedCount / timeframe) * 100);

                return (
                  <tr key={habit.key}>
                    <td className="sticky right-0 z-10 bg-white dark:bg-[#141b16] border-b border-[#E5E2D9] dark:border-[#243327] py-2 pl-3 pr-1 whitespace-nowrap">
                      <span className="text-xs font-bold text-[#1A1A1A] font-serif block">
                        {habit.title}
                      </span>
                      <span className="text-[9px] text-gray-400 font-mono tabular-nums">
                        {completedCount}/{timeframe} يوم
                      </span>
                    </td>

                    {datesDescending.map((dateStr) => {
                      const active = Boolean(logs[dateStr]?.extraprayers?.[habit.key]);
                      return (
                        <td
                          key={dateStr}
                          className={`border-b border-[#E5E2D9] dark:border-[#243327] p-1 text-center ${
                            dateStr === todayStr ? 'bg-[#2D4F1E]/4 dark:bg-[#4da638]/8' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleExtraHabit(habit.key, dateStr)}
                            aria-pressed={active}
                            title={`${habit.title} — ${getFormattedGregorianDate(dateStr)}: ${active ? 'مُؤدّى (انقر للإلغاء)' : 'غير مُسجّل (انقر للتسجيل)'}`}
                            className={`w-7 h-7 mx-auto border flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                              active
                                ? habit.key === 'shaf' || habit.key === 'witr' || habit.key === 'duha'
                                  ? 'bg-[#D4AF37] border-[#D4AF37] text-white'
                                  : 'bg-[#2D4F1E] border-[#2D4F1E] text-white'
                                : 'bg-[#FDFBF7] dark:bg-[#19221c] border-[#E5E2D9] dark:border-[#243327] text-transparent hover:border-[#2D4F1E] dark:hover:border-[#4da638]'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </button>
                        </td>
                      );
                    })}

                    <td className="border-b border-[#E5E2D9] dark:border-[#243327] py-2 px-2 text-center font-mono tabular-nums">
                      <span className="text-xs font-bold text-[#2D4F1E] dark:text-[#4da638]">
                        {pct}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transparent Click-Outside Backdrop & Anchored Prayer Cell Editor Popover */}
      {editingPrayerCell && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setEditingPrayerCell(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label={`تعديل ${editingPrayerCell.arabicName}`}
            style={{
              top: `${editingPrayerCell.coords.top}px`,
              left: `${editingPrayerCell.coords.left}px`,
              width: '264px'
            }}
            className="fixed z-50 bg-white dark:bg-[#141b16] border border-[#2D4F1E] dark:border-[#3a533f] shadow-lg p-3 space-y-2.5 text-right"
          >
            {(() => {
              const activeStatus =
                logs[editingPrayerCell.dateStr]?.prayers?.[editingPrayerCell.prayerId] ||
                PrayerStatus.NOT_LOGGED;

              const statusOptions = [
                {
                  status: PrayerStatus.CONGREGATION,
                  label: 'جماعة',
                  icon: <Users className="w-3.5 h-3.5" />,
                  activeCls: 'bg-[#2D4F1E] text-white border-[#2D4F1E]'
                },
                {
                  status: PrayerStatus.ON_TIME,
                  label: 'في وقتها',
                  icon: <Check className="w-3.5 h-3.5" />,
                  activeCls: 'bg-emerald-600 text-white border-emerald-600'
                },
                {
                  status: PrayerStatus.LATE,
                  label: 'متأخر',
                  icon: <Clock className="w-3.5 h-3.5" />,
                  activeCls: 'bg-[#D4AF37] text-white border-[#D4AF37]'
                },
                {
                  status: PrayerStatus.NONE,
                  label: 'غير مؤداة',
                  icon: <X className="w-3.5 h-3.5" />,
                  activeCls: 'bg-rose-600 text-white border-rose-600'
                },
                {
                  status: PrayerStatus.DONT_REMEMBER,
                  label: 'لا أتذكر (—)',
                  icon: <span className="font-mono font-black text-xs">—</span>,
                  activeCls:
                    'bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 border-amber-400 dark:border-amber-600'
                }
              ];

              return (
                <>
                  <div className="flex items-center justify-between border-b border-[#E5E2D9] dark:border-[#243327] pb-2">
                    <div>
                      <div className="text-xs font-bold text-[#2D4F1E] dark:text-[#4da638] font-serif">
                        صلاة {editingPrayerCell.arabicName}
                      </div>
                      <div className="text-[10px] text-gray-500 font-sans">
                        {getFormattedGregorianDate(editingPrayerCell.dateStr)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingPrayerCell(null)}
                      className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                      aria-label="إغلاق"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {statusOptions.map((opt) => {
                      const isCurrent = activeStatus === opt.status;
                      return (
                        <button
                          key={opt.status}
                          type="button"
                          onClick={() =>
                            handleSetPrayerStatus(
                              editingPrayerCell.prayerId,
                              editingPrayerCell.dateStr,
                              opt.status
                            )
                          }
                          className={`px-2 py-1.5 text-[11px] font-bold border flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                            isCurrent
                              ? opt.activeCls
                              : 'bg-[#FDFBF7] dark:bg-[#19221c] border-[#E5E2D9] dark:border-[#243327] text-[#1A1A1A] hover:border-[#2D4F1E]'
                          } ${opt.status === PrayerStatus.DONT_REMEMBER ? 'col-span-2' : ''}`}
                          title={isCurrent ? 'اضغط مجدداً لإزالة التسجيل' : opt.label}
                        >
                          {opt.icon}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeStatus !== PrayerStatus.NOT_LOGGED && (
                    <button
                      type="button"
                      onClick={() =>
                        handleClearPrayerStatus(
                          editingPrayerCell.prayerId,
                          editingPrayerCell.dateStr
                        )
                      }
                      className="w-full py-1.5 border border-[#E5E2D9] dark:border-[#243327] text-[10px] font-bold text-gray-500 hover:text-rose-600 hover:border-rose-300 flex items-center justify-center gap-1 cursor-pointer transition-all"
                    >
                      <Eraser className="w-3 h-3" />
                      <span>مسح التسجيل (إعادة إلى غير مسجلة)</span>
                    </button>
                  )}
                </>
              );
            })()}
          </div>
        </>
      )}

      {/* Anchored Quran Quarters Stepper Popover */}
      {editingQuranCell && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setEditingQuranCell(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="تعديل أرباع القرآن"
            style={{
              top: `${editingQuranCell.coords.top}px`,
              left: `${editingQuranCell.coords.left}px`,
              width: '220px'
            }}
            className="fixed z-50 bg-white dark:bg-[#141b16] border border-[#2D4F1E] dark:border-[#3a533f] shadow-lg p-3 space-y-2.5 text-right"
          >
            {(() => {
              const count = logs[editingQuranCell.dateStr]?.quranPages || 0;
              return (
                <>
                  <div className="flex items-center justify-between border-b border-[#E5E2D9] dark:border-[#243327] pb-2">
                    <div>
                      <div className="text-xs font-bold text-[#2D4F1E] dark:text-[#4da638] font-serif">
                        أرباع القرآن الكريم
                      </div>
                      <div className="text-[10px] text-gray-500 font-sans">
                        {getFormattedGregorianDate(editingQuranCell.dateStr)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingQuranCell(null)}
                      className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                      aria-label="إغلاق"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleAdjustQuranQuarters(editingQuranCell.dateStr, -1)}
                      disabled={count <= 0}
                      className="p-2 border border-[#E5E2D9] dark:border-[#243327] hover:border-[#2D4F1E] disabled:opacity-40 cursor-pointer"
                      title="إنقاص ربع"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>

                    <div className="text-center font-mono tabular-nums">
                      <span className="text-lg font-extrabold text-[#2D4F1E] dark:text-[#4da638]">
                        {count}
                      </span>
                      <span className="text-[10px] text-gray-500 block font-sans">ربع مقروء</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdjustQuranQuarters(editingQuranCell.dateStr, 1)}
                      className="p-2 bg-[#2D4F1E] text-white border border-[#2D4F1E] hover:brightness-110 cursor-pointer"
                      title="إضافة ربع"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {count > 0 && (
                    <button
                      type="button"
                      onClick={() => handleAdjustQuranQuarters(editingQuranCell.dateStr, 'reset')}
                      className="w-full py-1 border border-[#E5E2D9] dark:border-[#243327] text-[10px] font-bold text-gray-500 hover:text-rose-600 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>إعادة إلى ٠</span>
                    </button>
                  )}
                </>
              );
            })()}
          </div>
        </>
      )}

    </div>
  );
}
