import '@pages/sidepanel/SidePanel.css';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';

import { Box, CircularProgress } from '@mui/material';
import BottomNavigation from '@root/src/pages/sidepanel/components/BottomNavigation';
import { useCurrentTabState } from '@root/src/pages/sidepanel/hooks/useCurrentTabState';
import Configuration from '@root/src/pages/sidepanel/sections/Configuration';
import Content from '@root/src/pages/sidepanel/sections/Content';
import Debugger, { DEBUGGER_TABS } from '@root/src/pages/sidepanel/sections/Debugger';
import Personalization from '@root/src/pages/sidepanel/sections/Personalization';
import Profile from '@root/src/pages/sidepanel/sections/Profile';
import { hasProfile, hasTagConfig } from '@root/src/pages/sidepanel/utils/domainStateHelpers';
import { TagConfigModel } from '@root/src/shared/models/tagConfigModel';
import { EmitLog } from '@src/shared/components/EmitLog';

import TagStatus from './sections/TagStatus';

interface SidePanelProps {
  key: any;
  isEnabled: boolean;
}

const SidePanel: React.FC<SidePanelProps> = ({ key, isEnabled }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Get per-tab state from hook
  const {
    tagConfig: currentTabTagConfig,
    profile: currentTabProfile,
    domainState,
    tagActivity,
    url: currentTabUrl,
  } = useCurrentTabState();

  const [isLoading, setIsLoading] = useState(true);
  const [profileIsLoading, setProfileIsLoading] = useState(false);
  const [debugTab, setDebugTab] = useState(0);
  const [profileTab, setProfileTab] = useState(0);
  const [personalizationTab, setPersonalizationTab] = useState(0);

  const tagConfig = currentTabTagConfig as TagConfigModel;
  const currentProfile = currentTabProfile;
  const tagIsInstalled = hasTagConfig(domainState);
  const candidates = useMemo(() => tagConfig?.pathfora?.publish?.candidates || {}, [tagConfig]);
  // The tag's account ID, for Lytics API calls that need no token
  const accountId = typeof tagConfig?.cid?.[0] === 'string' ? tagConfig.cid[0] : undefined;

  const activePath = useMemo(() => {
    return location.pathname === '/src/pages/sidepanel/index.html' ? '/' : location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    EmitLog({ name: 'sidepanel', payload: { msg: 'SidePanel reset.' } });

    if (hasTagConfig(domainState)) {
      setIsLoading(false);
      EmitLog({
        name: 'sidepanel',
        payload: { msg: 'Tag config updated from per-tab storage', config: currentTabTagConfig },
      });
    } else if (isEnabled) {
      setIsLoading(true);
      chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        if (tabs[0]?.id) {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'getConfig' }, response => {
            setIsLoading(false);
            if (chrome.runtime.lastError) {
              EmitLog({
                name: 'sidepanel',
                payload: { msg: 'No response from content script', error: chrome.runtime.lastError.message },
              });
            } else if (response) {
              EmitLog({ name: 'sidepanel', payload: { msg: 'Config response received', data: response } });
            }
          });
        }
      });
    }

    if (hasProfile(domainState)) {
      setProfileIsLoading(false);
      EmitLog({
        name: 'sidepanel',
        payload: { msg: 'Profile updated from per-tab storage' },
      });
    } else if (isEnabled) {
      setProfileIsLoading(true);
      chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
        if (tabs[0]?.id) {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'getEntity' }, response => {
            setProfileIsLoading(false);
            if (!chrome.runtime.lastError && response) {
              EmitLog({ name: 'sidepanel', payload: { msg: 'Entity response received', data: response } });
            }
          });
        }
      });
    }
  }, [key, currentTabTagConfig, currentTabProfile, domainState, isEnabled]);

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  // "See all" on the Status page opens Debug with the Activity tab selected
  const handleSeeAllActivity = useCallback(() => {
    setDebugTab(DEBUGGER_TABS.activity);
    navigate('/debug');
  }, [navigate]);

  return (
    <>
      {isLoading ? (
        <Box width={'100%'} display="flex" justifyContent={'center'} alignItems={'center'} pt={5}>
          <CircularProgress color="secondary" />
        </Box>
      ) : (
        <>
          <Box
            justifyContent={'center'}
            alignItems={'flex-start'}
            display="flex"
            flexDirection="column"
            sx={{
              height: 'calc(100vh - 160px)', // Full height minus top navigation (~90px) and bottom navigation (70px)
              overflow: 'hidden',
            }}>
            <Routes>
              <Route path="/settings" element={<Configuration />} />
              <Route
                path="/profile"
                element={
                  <Profile
                    profileIsLoading={profileIsLoading}
                    profile={currentProfile}
                    accountId={accountId}
                    preloadDisabled={tagConfig?.entity?.preload === false}
                    getter={profileTab}
                    setter={setProfileTab}
                  />
                }
              />
              <Route path="/content" element={<Content accountId={accountId} pageUrl={currentTabUrl} />} />
              <Route
                path="/personalization"
                element={
                  <Personalization candidates={candidates} getter={personalizationTab} setter={setPersonalizationTab} />
                }
              />
              <Route
                path="/debug"
                element={
                  <Debugger
                    tagIsInstalled={tagIsInstalled}
                    tagConfig={tagConfig}
                    getter={debugTab}
                    setter={setDebugTab}
                  />
                }
              />
              <Route
                path="*"
                element={
                  <TagStatus
                    tagIsInstalled={tagIsInstalled}
                    tagConfig={tagConfig}
                    tagActivity={tagActivity}
                    onSeeAllActivity={handleSeeAllActivity}
                  />
                }
              />
            </Routes>
          </Box>
          <BottomNavigation value={activePath} onChange={newValue => handleNavigation(newValue)} />
        </>
      )}
    </>
  );
};

export default SidePanel;
