import React from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { appColors } from '@root/src/theme/palette';
import { appContent } from '@root/src/shared/content/appContent';

interface ProfileMetadataProps {
  lastUpdated: string;
  textContent?: typeof appContent.profileMetadata;
}

const Container = styled(Box)(({ theme }) => ({
  width: '100%',
  backgroundColor: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  padding: theme.spacing(3, 2),
  display: 'flex',
  flexDirection: 'column',
  cursor: 'default',
  transition: 'none',
  '&:hover': {
    boxShadow: 'none',
    transform: 'none',
  },
}));

const FieldRow = styled(Stack)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

const FieldLabel = styled(Typography)(() => ({
  font: '700 0.875rem/1 SF Pro, -apple-system, BlinkMacSystemFont, sans-serif', // Bold 14px, line-height 100%
  letterSpacing: '-0.03125rem', // -0.5px
  color: appColors.neutral[600], // #383838
  width: '8.25rem', // Fixed width to force wrap - 100px
  wordWrap: 'break-word',
}));

const FieldValue = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.baseSmall,
  fontFamily: appColors.common.fontFamily,
  fontWeight: appColors.common.fontWeight.medium,
  color: appColors.neutral[600],
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  alignSelf: 'center',
  flex: 1,
}));

export const ProfileMetadata = ({
  lastUpdated,
  textContent = appContent.profileMetadata,
}: ProfileMetadataProps): JSX.Element => {
  return (
    <Container>
      {/* Profile Last Updated */}
      <FieldRow>
        <FieldLabel>{textContent.lastUpdatedLabel}</FieldLabel>
        <FieldValue title={lastUpdated}>{lastUpdated}</FieldValue>
      </FieldRow>
    </Container>
  );
};

export default ProfileMetadata;
