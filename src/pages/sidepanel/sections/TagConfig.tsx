import React from 'react';
import { Box } from '@mui/material';
import { styled } from '@mui/material/styles';
import { TagConfigModel } from '@root/src/shared/models/tagConfigModel';
import TreeDisplay from '@root/src/pages/sidepanel/components/TreeDisplay';

interface ConfigTabProps {
  tagConfig: TagConfigModel;
}

// TreeDisplay draws the dark panel itself.
const StyledPanel = styled(Box)(() => ({
  width: '100%',
  cursor: 'default',
  transition: 'none',
  '&:hover': {
    boxShadow: 'none',
    transform: 'none',
  },
}));

const TagConfig: React.FC<ConfigTabProps> = ({ tagConfig }) => {
  return (
    <StyledPanel>
      <TreeDisplay data={tagConfig} />
    </StyledPanel>
  );
};

export default TagConfig;
