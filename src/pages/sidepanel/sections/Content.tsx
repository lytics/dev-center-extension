import React, { useMemo } from 'react';
import { Box, Button, CircularProgress, Link, Stack } from '@mui/material';
import { ArticleOutlined } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import { getDocumentProblem, toDocumentLookupUrl } from '@root/src/pages/sidepanel/api/lyticsContentApi';
import InfoCard from '@root/src/pages/sidepanel/components/InfoCard';
import { SectionHeader } from '@root/src/pages/sidepanel/components/SectionHeader';
import { useContentDocument } from '@root/src/pages/sidepanel/hooks/query-hooks/useContentDocument';
import AnalyzePage from '@root/src/pages/sidepanel/sections/content/AnalyzePage';
import ContentHealth from '@root/src/pages/sidepanel/sections/content/ContentHealth';
import DocumentHeader from '@root/src/pages/sidepanel/sections/content/DocumentHeader';
import AudienceMembership from '@root/src/pages/sidepanel/sections/profile/AudienceMembership';
import Interests from '@root/src/pages/sidepanel/sections/profile/Interests';
import { getTopTopics } from '@root/src/pages/sidepanel/utils/contentFormat';
import { LYTICS_APP_URL } from '@root/src/shared/lyticsUrls';
import { appColors } from '@root/src/theme/palette';
import { appContent, TextContent } from '@root/src/shared/content/appContent';
import { ContentDocument } from '@root/src/shared/models/contentModel';

/** The Lytics app's Content Index, where a URL can be analyzed by hand. */
export const LYTICS_CONTENT_INDEX_URL = `${LYTICS_APP_URL}/content/index`;

/** How many topics "What it's about" shows. */
export const DOCUMENT_TOPICS_LIMIT = 20;

interface ContentProps {
  /** The account ID from the tag's config (`cid[0]`). */
  accountId?: string;
  /** The URL of the page in the current tab. */
  pageUrl: string;
  textContent?: TextContent<typeof appContent.contentPage>;
}

const StyledPage = styled(Stack)(() => ({
  alignItems: 'flex-start',
  justifyContent: 'flex-start',
  height: '100%',
  width: '100%',
}));

const StyledScrollArea = styled(Box)(({ theme }) => ({
  flexGrow: 1,
  height: 0,
  width: '100%',
  overflow: 'auto',
  padding: theme.spacing(1.25),
  paddingBottom: theme.spacing(12), // clear the bottom navigation
}));

const StyledCards = styled(Stack)(({ theme }) => ({
  width: '100%',
  gap: theme.spacing(1.5),
}));

const StyledLoading = styled(Box)(({ theme }) => ({
  margin: theme.spacing(2),
}));

const StyledLink = styled(Link)(() => ({
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.semiBold,
  color: appColors.common.colors.accent,
}));

const StyledRetryButton = styled(Button)(() => ({
  color: appColors.common.colors.accent,
  fontWeight: appColors.common.fontWeight.semiBold,
  textTransform: 'none',
}));

interface DocumentDetailsProps {
  document: ContentDocument;
  /** Actions on the page, shown after its content health. */
  actions: React.ReactNode;
}

const DocumentDetails = ({ document, actions }: DocumentDetailsProps): JSX.Element => {
  const topics = useMemo(
    () =>
      getTopTopics(document.topics, DOCUMENT_TOPICS_LIMIT).map(topic => ({
        label: topic.label,
        value: Math.round(Math.min(topic.value, 1) * 100),
      })),
    [document.topics],
  );

  return (
    <>
      <DocumentHeader document={document} />
      <ContentHealth document={document} />
      {actions}
      <Interests hasData={topics.length > 0} interests={topics} textContent={appContent.documentTopics} />
      <AudienceMembership audiences={document.collections} textContent={appContent.documentCollections} />
    </>
  );
};

/**
 * What Lytics knows about the page in the current tab: its document, content health, topics and collections.
 * Moving to another page (including in a single-page app) loads that page's document.
 */
export const Content = ({ accountId, pageUrl, textContent = appContent.contentPage }: ContentProps): JSX.Element => {
  const query = useContentDocument(accountId, pageUrl);
  const lookupUrl = toDocumentLookupUrl(pageUrl);
  const canLookUp = Boolean(lookupUrl);

  const renderBody = (): React.ReactNode => {
    if (!accountId) {
      return <InfoCard title={textContent.noAccountTitle} body={textContent.noAccountBody} />;
    }
    if (!canLookUp) {
      return <InfoCard title={textContent.unsupportedUrlTitle} body={textContent.unsupportedUrlBody} />;
    }
    if (query.isPending) {
      return (
        <StyledLoading>
          <CircularProgress color="secondary" aria-label={textContent.loadingLabel} />
        </StyledLoading>
      );
    }
    if (query.isError) {
      const problem = getDocumentProblem(query.error);
      if (problem === 'unsupported-url') {
        return <InfoCard title={textContent.unsupportedUrlTitle} body={textContent.unsupportedUrlBody} />;
      }
      if (problem === 'unknown-account') {
        return <InfoCard title={textContent.unknownAccountTitle} body={textContent.unknownAccountBody} />;
      }
      return (
        <InfoCard title={textContent.failedTitle} body={textContent.failedBody}>
          <StyledRetryButton size="small" onClick={() => query.refetch()}>
            {textContent.retryLabel}
          </StyledRetryButton>
        </InfoCard>
      );
    }
    // Keyed by the page, so a message about one page doesn't stay up on the next
    const isInIndex = query.data.status === 'found';
    const actions = <AnalyzePage key={lookupUrl} accountId={accountId} pageUrl={pageUrl} isInIndex={isInIndex} />;
    if (query.data.status === 'not-found') {
      return (
        <>
          <InfoCard title={textContent.notFoundTitle} body={textContent.notFoundBody}>
            <StyledLink href={LYTICS_CONTENT_INDEX_URL} target="_blank" rel="noopener noreferrer">
              {textContent.contentIndexLinkText}
            </StyledLink>
          </InfoCard>
          {actions}
        </>
      );
    }
    return <DocumentDetails document={query.data.document} actions={actions} />;
  };

  return (
    <StyledPage>
      <SectionHeader icon={<ArticleOutlined />} title={appContent.sectionHeaders.content} />
      <StyledScrollArea>
        <StyledCards>{renderBody()}</StyledCards>
      </StyledScrollArea>
    </StyledPage>
  );
};

export default Content;
