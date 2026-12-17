import React, { useId, useMemo, useState } from 'react';
import { Box, Button, Link, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { ProfileAttribute } from '@root/src/pages/sidepanel/utils/profileAttributes';
import { appColors } from '@root/src/theme/palette';
import { appContent } from '@root/src/shared/content/appContent';

/** How many attributes show before "Show all". */
export const ATTRIBUTES_PREVIEW_LIMIT = 5;

interface AttributesProps {
  attributes: ProfileAttribute[];
  previewLimit?: number;
  textContent?: typeof appContent.attributes;
}

const Container = styled(Box)(({ theme }) => ({
  width: '100%',
  backgroundColor: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  padding: theme.spacing(3, 2),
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

const HeaderRow = styled(Stack)(() => ({
  display: 'flex',
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
}));

const TitleText = styled(Typography)(() => ({
  fontWeight: appColors.common.fontWeight.semiBold,
  fontSize: appColors.common.fontSize.base,
  color: appColors.neutral[900],
}));

const CountBadge = styled(Box)(({ theme }) => ({
  backgroundColor: appColors.neutral[100],
  borderRadius: theme.spacing(0.5), // 4px
  padding: theme.spacing(0.5, 1),
  fontSize: appColors.common.fontSize.baseSmall,
  fontWeight: appColors.common.fontWeight.semiBold,
  color: appColors.neutral[900],
}));

const AttributeList = styled('dl')(() => ({
  margin: 0,
  display: 'flex',
  flexDirection: 'column',
}));

const AttributeRow = styled('div')(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(1.5),
  padding: theme.spacing(1, 0),
  borderTop: `1px solid ${appColors.neutral[500]}`,
  '&:first-of-type': {
    borderTop: 'none',
    paddingTop: 0,
  },
}));

const AttributeName = styled('dt')(() => ({
  margin: 0,
  flex: '0 0 40%',
  minWidth: 0,
  fontFamily: appColors.common.fontFamilyMono,
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[600],
  overflowWrap: 'anywhere',
}));

const AttributeValue = styled('dd')(() => ({
  margin: 0,
  flex: 1,
  minWidth: 0,
  fontFamily: appColors.common.fontFamily,
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.medium,
  color: appColors.neutral[900],
  overflowWrap: 'anywhere',
  // Long values (lists, objects) stop after 3 lines; the title attribute holds the whole value
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 3,
  overflow: 'hidden',
}));

const EmptyValue = styled('span')(() => ({
  color: appColors.common.colors.textSecondary,
}));

const ToggleButton = styled(Button)(() => ({
  alignSelf: 'flex-start',
  color: appColors.common.colors.accent,
  fontWeight: appColors.common.fontWeight.semiBold,
  textTransform: 'none',
}));

const EmptyText = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[600],
}));

const DescriptionBox = styled(Box)(({ theme }) => ({
  width: '100%',
  padding: theme.spacing(1.5),
  backgroundColor: appColors.common.white,
  borderRadius: theme.spacing(1),
  border: `1px solid ${appColors.neutral[500]}`,
}));

const DescriptionText = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[300],
  lineHeight: appColors.common.lineHeight.tight,
  fontWeight: appColors.common.fontWeight.medium,
}));

const StyledLink = styled(Link)(() => ({
  fontWeight: appColors.common.fontWeight.bold,
  fontSize: appColors.common.fontSize.small,
  color: appColors.common.colors.accent,
  textDecoration: 'underline',
  cursor: 'pointer',
  '&:hover': {
    textDecoration: 'underline',
  },
}));

export const Attributes = ({
  attributes,
  previewLimit = ATTRIBUTES_PREVIEW_LIMIT,
  textContent = appContent.attributes,
}: AttributesProps): JSX.Element => {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();

  const hasMore = attributes.length > previewLimit;
  const visibleAttributes = useMemo(
    () => (expanded || !hasMore ? attributes : attributes.slice(0, previewLimit)),
    [attributes, expanded, hasMore, previewLimit],
  );

  return (
    <Container component="section" aria-label={textContent.title}>
      <HeaderRow>
        <TitleText>{textContent.title}</TitleText>
        <CountBadge>{attributes.length}</CountBadge>
      </HeaderRow>

      {attributes.length > 0 ? (
        <AttributeList id={listId}>
          {visibleAttributes.map(({ name, value }) => (
            <AttributeRow key={name}>
              <AttributeName>{name}</AttributeName>
              <AttributeValue title={value || undefined}>
                {value || <EmptyValue>{textContent.emptyValue}</EmptyValue>}
              </AttributeValue>
            </AttributeRow>
          ))}
        </AttributeList>
      ) : (
        <EmptyText>{textContent.emptyMessage}</EmptyText>
      )}

      {hasMore && (
        <ToggleButton
          size="small"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded(isExpanded => !isExpanded)}>
          {expanded ? textContent.showLessLabel : `${textContent.showAllLabel} (${attributes.length})`}
        </ToggleButton>
      )}

      <DescriptionBox>
        <DescriptionText>
          {textContent.description}{' '}
          <StyledLink
            href={textContent.learnMoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={textContent.learnMoreAriaLabel}>
            {textContent.learnMoreText}
          </StyledLink>
        </DescriptionText>
      </DescriptionBox>
    </Container>
  );
};

export default Attributes;
