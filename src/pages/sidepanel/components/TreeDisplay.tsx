import React from 'react';
import { styled } from '@mui/material/styles';
import ReactJson, { ThemeObject } from 'react-json-view';
import { appColors } from '@root/src/theme/palette';

interface TreeDisplayProps {
  data: object;
  collapsed?: boolean | number;
}

const { jsonViewer } = appColors.common.colors;

// react-json-view colors each part of the tree from a base16 slot. The comments name what each slot
// colors in a read-only viewer; slots marked "editing only" color the edit UI, which is turned off.
const jsonViewerTheme: ThemeObject = {
  base00: appColors.common.darkPanel, // background
  base01: appColors.common.darkPanel, // editing only
  base02: jsonViewer.guide, // indent guide lines, background of the null badge
  base03: jsonViewer.muted, // editing only
  base04: jsonViewer.muted, // item counts
  base05: jsonViewer.muted, // undefined
  base06: jsonViewer.muted, // editing only
  base07: jsonViewer.key, // keys and braces
  base08: jsonViewer.muted, // NaN
  base09: jsonViewer.string, // strings, and the "..." of a shortened string
  base0A: jsonViewer.muted, // null
  base0B: jsonViewer.number, // decimals
  base0C: jsonViewer.muted, // array indexes
  base0D: jsonViewer.boolean, // expanded arrow, dates, functions
  base0E: jsonViewer.boolean, // collapsed arrow, booleans
  base0F: jsonViewer.number, // integers, copy icon
};

// The library sets a generic `monospace` font on its root element; its `style` prop is the supported override.
const jsonViewerStyle: React.CSSProperties = {
  fontFamily: appColors.common.fontFamilyMono,
};

const StyledViewer = styled('div')(({ theme }) => ({
  height: '100%',
  overflow: 'auto',
  padding: theme.spacing(1.25),
  borderRadius: theme.spacing(1),
  backgroundColor: appColors.common.darkPanel,
  fontSize: appColors.common.fontSize.small,
  lineHeight: appColors.common.lineHeight.tight,
  // Long values such as URLs wrap instead of running off the panel.
  '& .string-value': {
    overflowWrap: 'anywhere',
  },
}));

const TreeDisplay: React.FC<TreeDisplayProps> = ({ data, collapsed }) => {
  return (
    <StyledViewer>
      <ReactJson
        src={data}
        name={false}
        theme={jsonViewerTheme}
        style={jsonViewerStyle}
        iconStyle="triangle"
        enableClipboard={true}
        displayDataTypes={false}
        displayObjectSize={true}
        quotesOnKeys={false}
        indentWidth={2}
        collapsed={collapsed || 1}
        collapseStringsAfterLength={100}
      />
    </StyledViewer>
  );
};

export default TreeDisplay;
