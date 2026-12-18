import React from 'react';
import { Box, Stack, Typography, LinearProgress } from '@mui/material';
import { styled } from '@mui/material/styles';
import { appColors } from '@root/src/theme/palette';
import { appContent } from '@root/src/shared/content/appContent';

interface ProfileHeaderProps {
  lyticsId: string;
  lastUid: string;
  // Omitted when there is no completeness data; the row is then hidden.
  completeness?: number;
  textContent?: typeof appContent.profileHeader;
}

const Container = styled(Box)(({ theme }) => ({
  width: '100%',
  backgroundColor: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  padding: '1.5rem 1rem',
  display: 'flex',
  flexDirection: 'column',
  gap: '1.5rem',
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
  alignItems: 'flex-start',
  gap: theme.spacing(1),
}));

const FieldLabel = styled(Typography)(() => ({
  fontWeight: appColors.common.fontWeight.semiBold,
  fontSize: appColors.common.fontSize.baseSmall,
  color: appColors.neutral[900],
  width: '7.5rem', // Fixed width for consistent alignment
  flexShrink: 0,
}));

const FieldValue = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.baseSmall,
  fontWeight: appColors.common.fontWeight.medium,
  color: appColors.neutral[600],
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  textAlign: 'right',
  flex: 1,
}));

const CompletenessContainer = styled(Stack)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: theme.spacing(1),
}));

const ProgressColumn = styled(Stack)(() => ({
  display: 'flex',
  flexDirection: 'column',
  gap: '0.25rem',
  flex: 1,
  overflow: 'hidden',
}));

const StyledLinearProgress = styled(LinearProgress)(({ theme }) => ({
  width: '100%',
  height: '0.5rem',
  borderRadius: theme.spacing(0.5),
  backgroundColor: appColors.common.colors.accentLight,
  '& .MuiLinearProgress-bar': {
    backgroundColor: appColors.common.colors.accent,
    borderRadius: theme.spacing(0.5),
  },
}));

const CompletenessLabel = styled(Typography)(() => ({
  font: `590 ${appColors.common.fontSize.small}/1 ${appColors.common.fontFamily}`, // 590 weight, 13px size, 100% line-height
  color: appColors.neutral[400],
  whiteSpace: 'nowrap',
  textAlign: 'center',
}));

export const ProfileHeader = ({
  lyticsId,
  lastUid,
  completeness,
  textContent = appContent.profileHeader,
}: ProfileHeaderProps): JSX.Element => {
  return (
    <Container>
      {/* Lytics ID */}
      <FieldRow>
        <FieldLabel>{textContent.lyticsIdLabel}</FieldLabel>
        <FieldValue title={lyticsId}>{lyticsId}</FieldValue>
      </FieldRow>

      {/* Last _UID (Cookie) */}
      <FieldRow>
        <FieldLabel>{textContent.lastUidLabel}</FieldLabel>
        <FieldValue title={lastUid}>{lastUid}</FieldValue>
      </FieldRow>

      {/* Profile Completeness */}
      {typeof completeness === 'number' && (
        <CompletenessContainer>
          <FieldLabel>{textContent.completenessLabel}</FieldLabel>
          <ProgressColumn>
            <StyledLinearProgress
              variant="determinate"
              value={completeness}
              aria-label={`${completeness}% ${textContent.completeText}`}
            />
            <CompletenessLabel>
              {completeness}% {textContent.completeText}
            </CompletenessLabel>
          </ProgressColumn>
        </CompletenessContainer>
      )}
    </Container>
  );
};

export default ProfileHeader;
