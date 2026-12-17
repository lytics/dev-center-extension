import React from 'react';
import { Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { appColors } from '@root/src/theme/palette';
import { appContent } from '@root/src/shared/content/appContent';

interface AutoDetectionIndicatorProps {
  currentDomain?: string;
  textContent?: typeof appContent.autoDetection;
}

const StyledIndicatorCard = styled(Stack)(({ theme }) => ({
  padding: `${theme.spacing(1.5)} ${theme.spacing(3)}`,
  borderRadius: theme.spacing(1),
  backgroundColor: appColors.common.colors.autoDetection.background,
  border: `${theme.spacing(0.125)} solid ${appColors.common.colors.autoDetection.border}`,
  cursor: 'default',
  transition: 'none',
  '&:hover': {
    boxShadow: 'none',
    transform: 'none',
  },
}));

const StyledRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(2),
  minWidth: 0,
}));

const StyledTitle = styled(Typography)(() => ({
  fontWeight: appColors.common.fontWeight.medium,
  color: appColors.neutral[900],
  flexShrink: 0,
  whiteSpace: 'nowrap',
}));

const StyledDomainLink = styled(Typography)(() => ({
  color: appColors.common.colors.autoDetection.domain,
  fontWeight: appColors.common.fontWeight.bold,
  textDecoration: 'underline',
  cursor: 'pointer',
  // Long domains truncate instead of crowding the title; the full domain is in the tooltip.
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  '&:hover': {
    textDecoration: 'underline',
    opacity: 0.8,
  },
}));

export const AutoDetectionIndicator = ({
  currentDomain = window.location.hostname,
  textContent = appContent.autoDetection,
}: AutoDetectionIndicatorProps): JSX.Element => {
  return (
    <StyledIndicatorCard>
      <StyledRow>
        <StyledTitle variant="body2">{textContent.autoDetectedTitle}</StyledTitle>

        <StyledDomainLink
          variant="body2"
          title={currentDomain}
          onClick={() => {
            chrome.tabs.create({ url: `https://${currentDomain}` });
          }}>
          {currentDomain}
        </StyledDomainLink>
      </StyledRow>
    </StyledIndicatorCard>
  );
};
