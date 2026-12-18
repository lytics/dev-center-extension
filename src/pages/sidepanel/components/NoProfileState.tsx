import React from 'react';
import { Box, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { appColors } from '@root/src/theme/palette';
import { appContent } from '@root/src/shared/content/appContent';

interface NoProfileStateProps {
  /** The tag's config has entity.preload set to false, so it never fetches a profile by itself. */
  preloadDisabled?: boolean;
  textContent?: typeof appContent.noProfile;
}

const StyledCard = styled(Box)(({ theme }) => ({
  width: '100%',
  marginTop: theme.spacing(1.5),
  padding: theme.spacing(3, 2),
  backgroundColor: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
  cursor: 'default',
  transition: 'none',
  '&:hover': {
    boxShadow: 'none',
    transform: 'none',
  },
}));

const StyledTitle = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.base,
  fontWeight: appColors.common.fontWeight.semiBold,
  color: appColors.neutral[900],
}));

const StyledText = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  lineHeight: appColors.common.lineHeight.tight,
  color: appColors.neutral[600],
}));

const StyledCode = styled('code')(() => ({
  fontFamily: appColors.common.fontFamilyMono,
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[900],
}));

/**
 * Shown on the Profile page when no profile has reached the extension, with the reason when it is known.
 */
export const NoProfileState = ({
  preloadDisabled = false,
  textContent = appContent.noProfile,
}: NoProfileStateProps): JSX.Element => {
  return (
    <StyledCard component="section" role="status" aria-label={textContent.title}>
      <StyledTitle variant="h3">{textContent.title}</StyledTitle>
      {preloadDisabled ? (
        <>
          <StyledText>
            {textContent.preloadOffBefore} <StyledCode>{textContent.preloadSetting}</StyledCode>
            {textContent.preloadOffAfter}
          </StyledText>
          <StyledText>
            {textContent.preloadOffHintBefore} <StyledCode>{textContent.loadEntityCall}</StyledCode>
            {textContent.preloadOffHintAfter}
          </StyledText>
        </>
      ) : (
        <StyledText>{textContent.description}</StyledText>
      )}
    </StyledCard>
  );
};

export default NoProfileState;
