import { Box, Skeleton, Stack } from '@mui/material';

/** Placeholder rows with the rhythm of a dense table. */
export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Stack spacing={1} sx={{ px: 2.5, py: 1.5 }} aria-busy="true" aria-label="Loading">
      <Skeleton variant="rounded" height={28} />
      {Array.from({ length: rows }, (_, i) => (
        <Box key={i}>
          <Skeleton variant="rounded" height={24} sx={{ opacity: 1 - i * 0.12 }} />
        </Box>
      ))}
    </Stack>
  );
}
