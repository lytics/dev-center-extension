import React, { useId } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Chip, Stack, Typography } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import TreeDisplay from '@root/src/pages/sidepanel/components/TreeDisplay';
import { formatLastActivity } from '@root/src/pages/sidepanel/utils/tagActivityHelpers';
import { appColors } from '@root/src/theme/palette';
import { EventModel, EventType } from '@root/src/shared/models/eventModel';

interface ActivityItemProps {
  event: EventModel;
}

// Collapsed details are unmounted, so long activity lists don't keep every payload tree mounted.
const accordionTransitionProps = { unmountOnExit: true };

const StyledAccordion = styled(Accordion)(() => ({
  backgroundColor: appColors.common.white,
  '&.MuiAccordion-root::before': {
    background: appColors.neutral[500],
  },
}));

const StyledSummaryRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  width: '100%',
  gap: theme.spacing(2),
}));

const StyledChip = styled(Chip)(() => ({
  color: appColors.common.colors.accent,
  backgroundColor: appColors.common.colors.accentLight,
  fontWeight: appColors.common.fontWeight.semiBold,
  fontSize: appColors.common.fontSize.small,
  borderColor: 'transparent',
}));

const StyledTime = styled(Typography)(() => ({
  color: appColors.common.colors.textSecondary,
  fontWeight: appColors.common.fontWeight.medium,
  fontSize: appColors.common.fontSize.small,
  whiteSpace: 'nowrap',
}));

const StyledDetails = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(1),
}));

const StyledDescription = styled(Typography)(({ theme }) => ({
  padding: theme.spacing(1),
  borderRadius: theme.spacing(0.5),
  backgroundColor: appColors.neutral[100],
  textAlign: 'left',
}));

/**
 * One tag activity event: its type and how long ago it happened, expanding to its description and,
 * for collected data, the payload that was sent.
 */
export const ActivityItem = ({ event }: ActivityItemProps): JSX.Element => {
  const id = useId();
  const payload = event.type === 'collect-data' ? event.queryParamObj || event.parsedBodyDataObj : undefined;

  return (
    <StyledAccordion disableGutters TransitionProps={accordionTransitionProps}>
      <AccordionSummary expandIcon={<ExpandMore />} aria-controls={`${id}-content`} id={`${id}-header`}>
        <StyledSummaryRow>
          <StyledChip size="small" variant="outlined" label={EventType[event.type] ?? event.type} />
          <StyledTime variant="body2">{formatLastActivity(event.ts)}</StyledTime>
        </StyledSummaryRow>
      </AccordionSummary>
      <AccordionDetails id={`${id}-content`} aria-labelledby={`${id}-header`}>
        <StyledDetails>
          <StyledDescription variant="body2">{event.description}</StyledDescription>
          {payload && <TreeDisplay data={payload} collapsed={2} />}
        </StyledDetails>
      </AccordionDetails>
    </StyledAccordion>
  );
};

export default ActivityItem;
