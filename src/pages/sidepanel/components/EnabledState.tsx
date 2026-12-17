import React from 'react';
import { Typography } from '@mui/material';
import { ConfigDomain } from '../assets/svg/ConfigDomain';
import { styled } from '@mui/material/styles';
import { appColors } from '@root/src/theme/palette';
import { appContent } from '@root/src/shared/content/appContent';
import { Container, StyledCard, Title, Description, StyledLink } from '@src/shared/components/SharedStyles';

// Extract the type from appContent for better type safety
type EnabledStateTextContent = typeof appContent.enabledState;

// Shown while the extension is on but no Lytics SDK has been detected on the current domain.
// Once the SDK is detected, the side panel shows the full toolkit instead.
interface EnabledStateProps {
  documentationUrl: string;
  textContent?: EnabledStateTextContent;
}

const OuterCard = styled(StyledCard)(({ theme }) => ({
  padding: `${theme.spacing(4)} ${theme.spacing(4)} ${theme.spacing(4)} ${theme.spacing(4)}`,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  gap: theme.spacing(2),
}));

const EnabledDocCard = styled(StyledCard)(({ theme }) => ({
  padding: theme.spacing(2.5),
  fontWeight: appColors.common.fontWeight.semiBold,
}));

const DocText = styled(Typography)(() => ({
  lineHeight: appColors.common.lineHeight.tight,
  fontSize: appColors.common.fontSize.small,
  color: appColors.common.colors.textSecondary,
  fontWeight: appColors.common.fontWeight.semiBold,
}));

export const EnabledState = ({
  documentationUrl,
  textContent = appContent.enabledState, // Default to centralized content
}: EnabledStateProps): JSX.Element => {
  return (
    <Container>
      <OuterCard>
        <ConfigDomain />
        <Title variant="h6" align="center">
          {textContent.noSdkTitle}
        </Title>
        <Description>
          {textContent.noSdkDescription}{' '}
          <StyledLink variant="body2" href={documentationUrl} target="_blank">
            {textContent.noSdkDocumentationText}
          </StyledLink>
          {textContent.noSdkSuffix}
        </Description>
      </OuterCard>
      <EnabledDocCard>
        <DocText align="center">{textContent.adBlockerNotice}</DocText>
      </EnabledDocCard>
    </Container>
  );
};
