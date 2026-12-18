import React from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { appColors } from '@root/src/theme/palette';

interface InfoCardProps {
  title: string;
  body?: string;
  /** Links or buttons under the text. */
  children?: React.ReactNode;
}

const StyledCard = styled(Box)(({ theme }) => ({
  width: '100%',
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

const StyledBody = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  lineHeight: appColors.common.lineHeight.tight,
  color: appColors.neutral[600],
}));

const StyledActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginTop: theme.spacing(0.5),
}));

/** A white card with a title, a sentence or two and optional actions, for empty and error states. */
export const InfoCard = ({ title, body, children }: InfoCardProps): JSX.Element => (
  <StyledCard component="section" role="status" aria-label={title}>
    <StyledTitle variant="h3">{title}</StyledTitle>
    {body && <StyledBody>{body}</StyledBody>}
    {children && <StyledActions>{children}</StyledActions>}
  </StyledCard>
);

export default InfoCard;
