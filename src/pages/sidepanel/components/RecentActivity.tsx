import React, { useMemo } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { ChevronRight } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import ActivityItem from '@root/src/pages/sidepanel/components/ActivityItem';
import { getRecentActivity, withActivityKeys } from '@root/src/pages/sidepanel/utils/tagActivityHelpers';
import { appColors } from '@root/src/theme/palette';
import { appContent } from '@root/src/shared/content/appContent';
import { EventModel } from '@root/src/shared/models/eventModel';

/** How many of the newest events the Status page shows before "See all". */
export const RECENT_ACTIVITY_LIMIT = 3;

interface RecentActivityProps {
  tagActivity: EventModel[];
  onSeeAll: () => void;
  limit?: number;
  textContent?: typeof appContent.recentActivity;
}

const StyledCard = styled(Box)(({ theme }) => ({
  background: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  marginTop: theme.spacing(2),
  overflow: 'hidden', // keep the rows inside the rounded corners
  cursor: 'default',
  transition: 'none',
  '&:hover': {
    boxShadow: 'none',
    transform: 'none',
  },
}));

const StyledHeader = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  minHeight: theme.spacing(6),
  padding: theme.spacing(0.5, 1, 0.5, 2),
}));

const StyledTitle = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.baseSmall,
  fontWeight: appColors.common.fontWeight.bold,
}));

const StyledSeeAllButton = styled(Button)(() => ({
  color: appColors.common.colors.accent,
  fontWeight: appColors.common.fontWeight.semiBold,
  textTransform: 'none',
}));

const StyledEmptyText = styled(Typography)(({ theme }) => ({
  padding: theme.spacing(0, 2, 2),
  color: appColors.common.colors.textSecondary,
  fontSize: appColors.common.fontSize.small,
}));

/**
 * Status page card with the newest tag activity, so it's visible without going to Debug → Activity.
 */
export const RecentActivity = ({
  tagActivity,
  onSeeAll,
  limit = RECENT_ACTIVITY_LIMIT,
  textContent = appContent.recentActivity,
}: RecentActivityProps): JSX.Element => {
  const allEvents = useMemo(() => getRecentActivity(tagActivity), [tagActivity]);
  const recentEvents = useMemo(() => withActivityKeys(allEvents.slice(0, limit)), [allEvents, limit]);

  return (
    <StyledCard component="section" aria-label={textContent.title}>
      <StyledHeader>
        <StyledTitle variant="h3">{textContent.title}</StyledTitle>
        {allEvents.length > 0 && (
          <StyledSeeAllButton size="small" endIcon={<ChevronRight />} onClick={onSeeAll}>
            {`${textContent.seeAllLabel} (${allEvents.length})`}
          </StyledSeeAllButton>
        )}
      </StyledHeader>
      {recentEvents.length === 0 ? (
        <StyledEmptyText>{textContent.emptyMessage}</StyledEmptyText>
      ) : (
        recentEvents.map(({ key, event }) => <ActivityItem key={key} event={event} />)
      )}
    </StyledCard>
  );
};

export default RecentActivity;
