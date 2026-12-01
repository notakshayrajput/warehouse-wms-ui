import { Alert, Box, Button, Typography } from '@mui/material';
import BlockIcon from '@mui/icons-material/Block';
import { Link as RouterLink } from 'react-router-dom';

export function NotAuthorized() {
  return (
    <Box data-testid="not-authorized" sx={{ maxWidth: 520, mx: 'auto', mt: 4 }}>
      <Alert severity="warning" icon={<BlockIcon />}>
        <Typography variant="h6" component="h1">
          Not authorized
        </Typography>
        <Typography variant="body2" sx={{ mb: 2 }}>
          Your role does not have access to this page.
        </Typography>
        <Button component={RouterLink} to="/" variant="outlined" size="small">
          Back to warehouse map
        </Button>
      </Alert>
    </Box>
  );
}
