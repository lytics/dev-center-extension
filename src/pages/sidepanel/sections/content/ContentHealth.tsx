import React, { useMemo } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { CancelOutlined, CheckCircleOutline, ErrorOutline } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import {
  getHealthChecks,
  getReadState,
  HealthStatus,
  summarizeHealth,
} from '@root/src/pages/sidepanel/utils/contentHealth';
import { appColors } from '@root/src/theme/palette';
import { appContent, TextContent } from '@root/src/shared/content/appContent';
import { ContentDocument } from '@root/src/shared/models/contentModel';

interface ContentHealthProps {
  document: ContentDocument;
  textContent?: TextContent<typeof appContent.contentHealth>;
}

const STATUS_COLORS: Record<HealthStatus, string> = {
  pass: appColors.common.colors.status.pass,
  warn: appColors.common.colors.status.warn,
  fail: appColors.common.colors.status.fail,
};

const STATUS_ICONS: Record<HealthStatus, typeof CheckCircleOutline> = {
  pass: CheckCircleOutline,
  warn: ErrorOutline,
  fail: CancelOutlined,
};

const StyledCard = styled(Box)(({ theme }) => ({
  width: '100%',
  padding: theme.spacing(3, 2),
  backgroundColor: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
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

const StyledHeadline = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.baseSmall,
  fontWeight: appColors.common.fontWeight.semiBold,
  color: appColors.neutral[900],
}));

const StyledDetail = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[600],
  lineHeight: appColors.common.lineHeight.tight,
}));

const StyledList = styled('ul')(() => ({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
}));

const StyledItem = styled('li')(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: theme.spacing(1),
  padding: theme.spacing(1, 0),
  borderTop: `1px solid ${appColors.neutral[500]}`,
  '&:first-of-type': {
    borderTop: 'none',
    paddingTop: 0,
  },
}));

const StyledIcon = styled(Box, { shouldForwardProp: prop => prop !== 'status' })<{ status: HealthStatus }>(
  ({ theme, status }) => ({
    display: 'flex',
    color: STATUS_COLORS[status],
    flexShrink: 0,
    marginTop: theme.spacing(0.125),
    '& svg': {
      fontSize: appColors.common.fontSize.base,
    },
  }),
);

const StyledCheckText = styled(Stack)(() => ({
  minWidth: 0,
}));

const StyledCheckLabel = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.medium,
  color: appColors.neutral[900],
}));

const StyledCheckDetail = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  color: appColors.common.colors.textSecondary,
  overflowWrap: 'anywhere',
}));

const VisuallyHidden = styled('span')(() => ({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
}));

/**
 * The checks the Lytics app runs on a document before it recommends it, with the same thresholds and wording.
 */
export const ContentHealth = ({
  document,
  textContent = appContent.contentHealth,
}: ContentHealthProps): JSX.Element => {
  const readState = getReadState(document);
  const checks = useMemo(() => getHealthChecks(document, textContent), [document, textContent]);
  const summary = summarizeHealth(checks, readState, textContent);

  return (
    <StyledCard component="section" aria-label={textContent.title}>
      <StyledTitle variant="h3">{textContent.title}</StyledTitle>
      <Stack>
        <StyledHeadline>{summary.headline}</StyledHeadline>
        <StyledDetail>{summary.detail}</StyledDetail>
      </Stack>

      {readState !== 'waiting' && (
        <StyledList aria-label={textContent.checksLabel}>
          {checks.map(check => {
            const Icon = STATUS_ICONS[check.status];
            return (
              <StyledItem key={check.id}>
                <StyledIcon status={check.status}>
                  <Icon aria-hidden="true" />
                </StyledIcon>
                <StyledCheckText>
                  <StyledCheckLabel>
                    <VisuallyHidden>{`${textContent.statusLabels[check.status]}: `}</VisuallyHidden>
                    {check.label}
                  </StyledCheckLabel>
                  {check.detail && <StyledCheckDetail>{check.detail}</StyledCheckDetail>}
                </StyledCheckText>
              </StyledItem>
            );
          })}
        </StyledList>
      )}
    </StyledCard>
  );
};

export default ContentHealth;
