import React, { useId, useState } from 'react';
import { Box, Button, Chip, CircularProgress, Link, Stack, Tooltip, Typography } from '@mui/material';
import { ArticleOutlined } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import { getRecommendationProblem, RecommendationProblem } from '@root/src/pages/sidepanel/api/lyticsContentApi';
import { useContentRecommendations } from '@root/src/pages/sidepanel/hooks/query-hooks/useContentRecommendations';
import { formatScore, getTopTopics, toPageHref, toReadableUrl } from '@root/src/pages/sidepanel/utils/contentFormat';
import { appColors } from '@root/src/theme/palette';
import { appContent, TextContent } from '@root/src/shared/content/appContent';
import { ContentRecommendation } from '@root/src/shared/models/contentModel';

/** How many recommendations show before "Show all". */
export const RECOMMENDATIONS_PREVIEW_LIMIT = 3;
/** How many of a page's topics show under it. */
const TOPICS_PER_RECOMMENDATION = 2;

type RecommendationsText = TextContent<typeof appContent.contentRecommendations>;

interface ContentRecommendationsProps {
  /** The account ID from the tag's config (`cid[0]`). */
  accountId?: string;
  /** The visitor ID (`_uid`) the tag added to the profile. */
  uid?: string;
  previewLimit?: number;
  textContent?: RecommendationsText;
}

const PROBLEM_TEXT: Record<RecommendationProblem, keyof RecommendationsText> = {
  'not-enabled': 'notEnabled',
  unauthorized: 'unauthorized',
  'model-not-ready': 'modelNotReady',
  'rate-limited': 'rateLimited',
  'unknown-account': 'unknownAccount',
  failed: 'failed',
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

const StyledText = styled(Typography)(() => ({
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
  gap: theme.spacing(1.5),
  padding: theme.spacing(1.25, 0),
  borderTop: `1px solid ${appColors.neutral[500]}`,
  '&:first-of-type': {
    borderTop: 'none',
    paddingTop: 0,
  },
}));

const StyledThumbnail = styled('img')(({ theme }) => ({
  flexShrink: 0,
  width: theme.spacing(7),
  height: theme.spacing(7),
  objectFit: 'cover',
  borderRadius: theme.spacing(1),
  backgroundColor: appColors.neutral[100],
}));

const StyledThumbnailPlaceholder = styled(Box)(({ theme }) => ({
  flexShrink: 0,
  width: theme.spacing(7),
  height: theme.spacing(7),
  borderRadius: theme.spacing(1),
  backgroundColor: appColors.neutral[100],
  color: appColors.neutral[400],
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

const StyledItemText = styled(Stack)(({ theme }) => ({
  minWidth: 0,
  flex: 1,
  gap: theme.spacing(0.25),
}));

const StyledItemLink = styled(Link)(() => ({
  fontSize: appColors.common.fontSize.baseSmall,
  fontWeight: appColors.common.fontWeight.semiBold,
  color: appColors.neutral[900],
  lineHeight: appColors.common.lineHeight.tight,
  overflowWrap: 'anywhere',
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  '&:hover': {
    color: appColors.common.colors.accent,
  },
}));

const StyledItemUrl = styled(Typography)(() => ({
  fontFamily: appColors.common.fontFamilyMono,
  fontSize: appColors.common.fontSize.small,
  color: appColors.common.colors.textSecondary,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

const StyledMeta = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  marginTop: theme.spacing(0.25),
}));

const StyledConfidence = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[600],
}));

const StyledChip = styled(Chip)(() => ({
  height: 'auto',
  backgroundColor: appColors.common.colors.accentLight,
  color: appColors.neutral[900],
  fontSize: appColors.common.fontSize.small,
  '& .MuiChip-label': {
    padding: '0.0625rem 0.5rem',
  },
}));

const StyledVisitedChip = styled(StyledChip)(() => ({
  backgroundColor: appColors.neutral[100],
}));

const StyledButton = styled(Button)(() => ({
  alignSelf: 'flex-start',
  color: appColors.common.colors.accent,
  fontWeight: appColors.common.fontWeight.semiBold,
  textTransform: 'none',
}));

const StyledLearnMore = styled(Link)(() => ({
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.bold,
  color: appColors.common.colors.accent,
}));

const RecommendationItem = ({
  item,
  textContent,
}: {
  item: ContentRecommendation;
  textContent: RecommendationsText;
}): JSX.Element => {
  const topics = getTopTopics(item.topics, TOPICS_PER_RECOMMENDATION);

  return (
    <StyledItem>
      {item.primaryImage ? (
        <StyledThumbnail
          src={item.primaryImage}
          alt={textContent.imageAlt}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <StyledThumbnailPlaceholder aria-hidden="true">
          <ArticleOutlined />
        </StyledThumbnailPlaceholder>
      )}
      <StyledItemText>
        <StyledItemLink
          underline="hover"
          href={toPageHref(item.url, item.https)}
          target="_blank"
          rel="noopener noreferrer"
          title={item.summary}>
          {item.title ?? toReadableUrl(item.url)}
        </StyledItemLink>
        <StyledItemUrl title={item.url}>{item.url}</StyledItemUrl>
        <StyledMeta>
          <Tooltip title={textContent.confidenceHint} placement="top" arrow>
            <StyledConfidence>{`${textContent.confidenceLabel} ${formatScore(item.confidence)}`}</StyledConfidence>
          </Tooltip>
          {topics.map(topic => (
            <StyledChip key={topic.label} label={topic.label} size="small" />
          ))}
          {item.visited && <StyledVisitedChip label={textContent.visitedLabel} size="small" />}
        </StyledMeta>
      </StyledItemText>
    </StyledItem>
  );
};

/**
 * The content Lytics would recommend to the current visitor. Asks Lytics only when the account or the
 * visitor ID changes.
 */
export const ContentRecommendations = ({
  accountId,
  uid,
  previewLimit = RECOMMENDATIONS_PREVIEW_LIMIT,
  textContent = appContent.contentRecommendations,
}: ContentRecommendationsProps): JSX.Element => {
  const query = useContentRecommendations(accountId, uid);
  const [expanded, setExpanded] = useState(false);
  const listId = useId();

  const renderBody = (): React.ReactNode => {
    if (!accountId) {
      return <StyledText>{textContent.noAccount}</StyledText>;
    }
    if (!uid) {
      return <StyledText>{textContent.noVisitorId}</StyledText>;
    }
    if (query.isPending) {
      return <CircularProgress color="secondary" size={24} aria-label={textContent.loadingLabel} />;
    }
    if (query.isError) {
      const problem = getRecommendationProblem(query.error);
      return (
        <>
          <StyledText>{textContent[PROBLEM_TEXT[problem]]}</StyledText>
          {problem === 'not-enabled' && (
            <StyledLearnMore
              href={textContent.learnMoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={textContent.learnMoreAriaLabel}>
              {textContent.learnMoreText}
            </StyledLearnMore>
          )}
          {(problem === 'failed' || problem === 'rate-limited') && (
            <StyledButton size="small" onClick={() => query.refetch()}>
              {textContent.retryLabel}
            </StyledButton>
          )}
        </>
      );
    }

    const items = query.data;
    if (items.length === 0) {
      return <StyledText>{textContent.emptyMessage}</StyledText>;
    }

    const hasMore = items.length > previewLimit;
    const visibleItems = expanded || !hasMore ? items : items.slice(0, previewLimit);

    return (
      <>
        <StyledList id={listId}>
          {visibleItems.map(item => (
            <RecommendationItem key={item.id ?? item.url} item={item} textContent={textContent} />
          ))}
        </StyledList>
        {hasMore && (
          <StyledButton
            size="small"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={() => setExpanded(isExpanded => !isExpanded)}>
            {expanded ? textContent.showLessLabel : `${textContent.showAllLabel} (${items.length})`}
          </StyledButton>
        )}
      </>
    );
  };

  return (
    <StyledCard component="section" aria-label={textContent.title}>
      <Stack>
        <StyledTitle variant="h3">{textContent.title}</StyledTitle>
        <StyledText>{textContent.description}</StyledText>
      </Stack>
      {renderBody()}
    </StyledCard>
  );
};

export default ContentRecommendations;
