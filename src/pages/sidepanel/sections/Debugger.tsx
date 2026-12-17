import React, { Dispatch, SetStateAction } from 'react';
import { Box, Stack } from '@mui/material';
import CustomTabPanel from '@root/src/pages/sidepanel/components/CustomTabPanel';
import { TabNavigation } from '@root/src/pages/sidepanel/components/TabNavigation';
import { SectionHeader } from '@root/src/pages/sidepanel/components/SectionHeader';
import { DebugIcon } from '@root/src/pages/sidepanel/assets/svg/DebugIcon';
import TagActivity from '@root/src/pages/sidepanel/sections/TagActivity';
import TagConfig from '@root/src/pages/sidepanel/sections/TagConfig';
import { TagConfigModel } from '@root/src/shared/models/tagConfigModel';
import { appContent } from '@root/src/shared/content/appContent';

/** Tab indexes, so other views can open a specific Debug tab. */
export const DEBUGGER_TABS = {
  configuration: 0,
  activity: 1,
} as const;

interface DebuggerProps {
  tagIsInstalled: boolean;
  tagConfig: TagConfigModel;
  getter: number;
  setter: Dispatch<SetStateAction<number>>;
}

const Debugger: React.FC<DebuggerProps> = ({ tagIsInstalled, tagConfig, getter, setter }) => {
  const handleSetTab = (event: React.SyntheticEvent, newValue: number) => {
    setter(newValue);
  };

  const tabs = [
    { id: 'configuration', label: appContent.debuggerTabs.configuration, disabled: !tagIsInstalled },
    { id: 'activity', label: appContent.debuggerTabs.activity, disabled: !tagIsInstalled },
  ];

  return (
    <Stack alignItems={'flex-start'} justifyContent={'flex-start'} height={'100%'} width={'100%'}>
      <SectionHeader icon={<DebugIcon />} title={appContent.sectionHeaders.debug} />
      <TabNavigation tabs={tabs} value={getter} onChange={handleSetTab} />
      <Box flexGrow={1} width={'100%'} overflow={'auto'} sx={{ height: 0, paddingTop: '0.75rem' }}>
        <CustomTabPanel value={getter} index={DEBUGGER_TABS.configuration}>
          <TagConfig tagConfig={tagConfig} />
        </CustomTabPanel>
        <CustomTabPanel value={getter} index={DEBUGGER_TABS.activity}>
          <TagActivity />
        </CustomTabPanel>
      </Box>
    </Stack>
  );
};

export default Debugger;
