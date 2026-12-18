import React, { Dispatch, SetStateAction } from 'react';
import { Box, Stack, CircularProgress } from '@mui/material';
import { styled } from '@mui/material/styles';
import CustomTabPanel from '@root/src/pages/sidepanel/components/CustomTabPanel';
import { TabNavigation } from '@root/src/pages/sidepanel/components/TabNavigation';
import { SectionHeader } from '@root/src/pages/sidepanel/components/SectionHeader';
import { ProfileIcon } from '@root/src/pages/sidepanel/assets/svg/ProfileIcon';
import ProfileDetail from '@root/src/pages/sidepanel/sections/ProfileDetail';
import ProfileSummary from '@root/src/pages/sidepanel/sections/ProfileSummary';
import NoProfileState from '@root/src/pages/sidepanel/components/NoProfileState';
import { hasProfileData } from '@root/src/pages/sidepanel/utils/domainStateHelpers';
import { appContent } from '@root/src/shared/content/appContent';

interface ProfileTabProps {
  profile: any;
  profileIsLoading: boolean;
  /** The tag's config has entity.preload set to false. */
  preloadDisabled?: boolean;
  /** The account ID from the tag's config, for content recommendations. */
  accountId?: string;
  getter: number;
  setter: Dispatch<SetStateAction<number>>;
}

const StyledLoading = styled(Box)(({ theme }) => ({
  margin: theme.spacing(2),
}));

const Profile: React.FC<ProfileTabProps> = ({
  profileIsLoading,
  profile,
  preloadDisabled = false,
  accountId,
  getter,
  setter,
}) => {
  const profileLoaded = hasProfileData(profile);

  const handleSetTab = (event: React.SyntheticEvent, newValue: number) => {
    setter(newValue);
  };

  const tabs = [
    { id: 'summary', label: appContent.profileTabs.summary, disabled: false },
    { id: 'details', label: appContent.profileTabs.details, disabled: profileIsLoading || !profileLoaded },
  ];

  return (
    <Stack alignItems={'flex-start'} justifyContent={'flex-start'} height={'100%'} width={'100%'}>
      <SectionHeader icon={<ProfileIcon />} title={appContent.sectionHeaders.profile} />
      <TabNavigation tabs={tabs} value={getter} onChange={handleSetTab} />
      <Box flexGrow={1} width={'100%'} overflow={'auto'} sx={{ height: 0 }}>
        <CustomTabPanel value={getter} index={0}>
          {profileIsLoading ? (
            <StyledLoading>
              <CircularProgress color="secondary" />
            </StyledLoading>
          ) : profileLoaded ? (
            <ProfileSummary profile={profile} accountId={accountId} />
          ) : (
            <NoProfileState preloadDisabled={preloadDisabled} />
          )}
        </CustomTabPanel>
        <CustomTabPanel value={getter} index={1}>
          {profileLoaded ? <ProfileDetail profile={profile} /> : <NoProfileState preloadDisabled={preloadDisabled} />}
        </CustomTabPanel>
      </Box>
    </Stack>
  );
};

export default Profile;
