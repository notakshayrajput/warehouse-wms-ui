import { useLayoutEffect, useRef, useState } from 'react';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import type { HistoryDay } from '../api/types';
import { fonts, stateColors, tokens } from '../theme';
import { formatDay, formatWeekday } from '../utils/format';

const CHART_HEIGHT = 280;

/**
 * Width of an element, measured synchronously before the first paint and kept in sync with a
 * ResizeObserver. Recharts' ResponsiveContainer renders nothing until its own ResizeObserver
 * callback reports a size, so the chart could stay blank; measuring in a layout effect avoids that.
 */
function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setWidth(Math.floor(el.getBoundingClientRect().width));
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Stacked bars: occupied + free always sum to the 24 storage bays. */
export function HistoryChart({ days }: { days: HistoryDay[] }) {
  const theme = useTheme();
  // On phones each bar is ~35px wide: "Mon 30 Nov" labels would overlap, so the axis shows
  // the weekday only and the tooltip keeps the full date.
  const compact = useMediaQuery(theme.breakpoints.down('sm'));
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const data = days.map((d) => ({
    ...d,
    label: compact ? formatWeekday(d.date) : formatDay(d.date),
    fullLabel: formatDay(d.date),
  }));
  const tick = { fontSize: 13, fill: tokens.muted, fontFamily: fonts.body };

  return (
    <Box
      ref={ref}
      data-testid="history-chart"
      role="img"
      aria-label="Stacked bar chart of occupied and free storage bays for each of the last 7 days. The same data is in the table below."
      // Explicit height and minWidth 0 so the chart has a real box inside flex and grid parents.
      sx={{ width: '100%', minWidth: 0, height: CHART_HEIGHT }}
    >
      {width > 0 && (
        <BarChart width={width} height={CHART_HEIGHT} data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid stroke={tokens.divider} vertical={false} />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: tokens.border }} interval={0} />
          <YAxis domain={[0, 24]} ticks={[0, 6, 12, 18, 24]} allowDecimals={false} tick={tick} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: 'rgba(23,35,45,0.06)' }}
            labelFormatter={(label, payload) => payload?.[0]?.payload?.fullLabel ?? label}
            contentStyle={{ borderRadius: 6, borderColor: tokens.border, fontFamily: fonts.body, fontSize: 13 }}
          />
          <Legend iconType="square" wrapperStyle={{ fontSize: 13, fontFamily: fonts.body, color: tokens.ink }} />
          {/* No grow-in animation: it restarted on every resize/refetch and could leave the bars at zero height. */}
          <Bar dataKey="occupied" name="Occupied" stackId="storage" fill={stateColors.occupied.main} isAnimationActive={false} />
          <Bar dataKey="free" name="Free" stackId="storage" fill={stateColors.free.main} radius={[3, 3, 0, 0]} isAnimationActive={false} />
        </BarChart>
      )}
    </Box>
  );
}
