import React from 'react';
import { CircularProgress, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { SaveState } from '@root/src/pages/sidepanel/hooks/useDocumentEdits';
import { appColors } from '@root/src/theme/palette';
import { appContent, TextContent } from '@root/src/shared/content/appContent';

interface SaveStatusProps {
  state: SaveState;
  textContent?: TextContent<typeof appContent.documentSaveStatus>;
}

const STATE_COLORS: Record<SaveState, string> = {
  saving: appColors.neutral[600],
  saved: appColors.common.colors.status.pass,
  slow: appColors.common.colors.status.warn,
};

const StyledStatus = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(0.75),
}));

const StyledSpinner = styled(CircularProgress)(() => ({
  color: appColors.common.colors.accent,
  flexShrink: 0,
}));

const StyledText = styled(Typography, { shouldForwardProp: prop => prop !== 'state' })<{ state: SaveState }>(
  ({ state }) => ({
    fontSize: appColors.common.fontSize.small,
    fontWeight: appColors.common.fontWeight.semiBold,
    lineHeight: appColors.common.lineHeight.tight,
    color: STATE_COLORS[state],
  }),
);

/** Whether Lytics has saved a change made from the Content page to the Content Index yet. */
export const SaveStatus = ({ state, textContent = appContent.documentSaveStatus }: SaveStatusProps): JSX.Element => (
  <StyledStatus role="status">
    {state === 'saving' && <StyledSpinner size={12} thickness={5} aria-hidden="true" />}
    <StyledText state={state}>{textContent[state]}</StyledText>
  </StyledStatus>
);

export default SaveStatus;
