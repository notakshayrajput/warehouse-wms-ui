import { Box, useMediaQuery, useTheme } from '@mui/material';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { HistoryDay } from '../api/types';
import { stateColors } from '../theme';
import { formatDay, formatWeekday } from '../utils/format';

/** Stacked bars: occupied + free always sum to the 24 storage locations. */
export function HistoryChart({ days }: { days: HistoryDay[] }) {
  const theme = useTheme();
  // On phones each bar is ~35px wide: "Mon 30 Nov" labels would overlap, so the axis shows
  // the weekday only and the tooltip keeps the full date.
  const compact = useMediaQuery(theme.breakpoints.down('sm'));
  const data = days.map((d) => ({
    ...d,
    label: compact ? formatWeekday(d.date) : formatDay(d.date),
    fullLabel: formatDay(d.date),
  }));
  return (
    <Box
      data-testid="history-chart"
      role="img"
      aria-label="Stacked bar chart of occupied and free storage locations for each of the last 7 days. The same data is in the table below."
      sx={{ width: '100%', height: 280 }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} interval={0} />
          <YAxis domain={[0, 24]} ticks={[0, 6, 12, 18, 24]} allowDecimals={false} tick={{ fontSize: 12 }} />
          <Tooltip labelFormatter={(label, payload) => payload?.[0]?.payload?.fullLabel ?? label} />
          <Legend />
          <Bar dataKey="occupied" name="Occupied" stackId="storage" fill={stateColors.occupied.border} />
          <Bar dataKey="free" name="Free" stackId="storage" fill={stateColors.free.border} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}
