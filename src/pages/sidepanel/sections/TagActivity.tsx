import React, { useEffect, useState } from 'react';
import { Box, Button } from '@mui/material';
import { Delete } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import ActivityItem from '@root/src/pages/sidepanel/components/ActivityItem';
import EmptyState from '@root/src/pages/sidepanel/components/EmptyState';
import { useCurrentTabState } from '@root/src/pages/sidepanel/hooks/useCurrentTabState';
import { getRecentActivity, withActivityKeys } from '@root/src/pages/sidepanel/utils/tagActivityHelpers';
import { appColors } from '@root/src/theme/palette';
import { appContent } from '@root/src/shared/content/appContent';
import { EventModel } from '@src/shared/models/eventModel';

interface TagActivityProps {
  textContent?: typeof appContent.tagActivity;
}

const StyledToolbar = styled(Box)(({ theme }) => ({
  textAlign: 'right',
  margin: theme.spacing(1),
}));

const StyledClearButton = styled(Button)(() => ({
  color: appColors.common.colors.accent,
}));

const StyledEmptyContainer = styled(Box)(({ theme }) => ({
  marginTop: theme.spacing(6),
}));

const StyledEmptyBody = styled(Box)(() => ({
  maxWidth: '23.4375rem', // 375px
}));

const StyledList = styled(Box)(({ theme }) => ({
  background: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  marginTop: theme.spacing(2),
}));

const TagActivity = ({ textContent = appContent.tagActivity }: TagActivityProps): JSX.Element => {
  const { tagActivity: currentTabActivity, clearActivity } = useCurrentTabState();
  const [tagActivity, setTagActivity] = useState<EventModel[]>([]);

  // Show the current tab's activity, most recent first
  useEffect(() => {
    setTagActivity(getRecentActivity(currentTabActivity));
  }, [currentTabActivity]);

  const handleClearActivity = async () => {
    await clearActivity();
    setTagActivity([]);
  };

  return (
    <Box>
      <StyledToolbar>
        <StyledClearButton size={'small'} variant={'text'} onClick={handleClearActivity} startIcon={<Delete />}>
          {textContent.clearLogsLabel}
        </StyledClearButton>
      </StyledToolbar>
      {tagActivity.length === 0 ? (
        <StyledEmptyContainer>
          <EmptyState type={'empty'} body={<StyledEmptyBody>{textContent.emptyStateMessage}</StyledEmptyBody>} />
        </StyledEmptyContainer>
      ) : (
        <StyledList>
          {withActivityKeys(tagActivity).map(({ key, event }) => (
            <ActivityItem key={key} event={event} />
          ))}
        </StyledList>
      )}
    </Box>
  );
};

export default TagActivity;
