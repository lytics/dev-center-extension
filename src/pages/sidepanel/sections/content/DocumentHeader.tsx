import React from 'react';
import { Box, Chip, Link, Stack, Typography } from '@mui/material';
import { OpenInNew } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import {
  formatDocumentDate,
  formatUnixDate,
  getLatestEnrichment,
  toReadableUrl,
} from '@root/src/pages/sidepanel/utils/contentFormat';
import { LYTICS_APP_URL } from '@root/src/shared/lyticsUrls';
import { appColors } from '@root/src/theme/palette';
import { appContent, TextContent } from '@root/src/shared/content/appContent';
import { ContentDocument } from '@root/src/shared/models/contentModel';

interface DocumentHeaderProps {
  document: ContentDocument;
  textContent?: TextContent<typeof appContent.contentPage>;
}

/** The document's page in the Lytics app. It opens in the account the app has selected. */
export const getLyticsDocumentUrl = (url: string): string =>
  `${LYTICS_APP_URL}/content/index/documents/url/${encodeURIComponent(url)}`;

const StyledCard = styled(Box)(({ theme }) => ({
  width: '100%',
  backgroundColor: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  overflow: 'hidden', // keep the image inside the rounded corners
  cursor: 'default',
  transition: 'none',
  '&:hover': {
    boxShadow: 'none',
    transform: 'none',
  },
}));

const StyledImage = styled('img')(({ theme }) => ({
  display: 'block',
  width: '100%',
  maxHeight: theme.spacing(20),
  objectFit: 'cover',
  backgroundColor: appColors.neutral[100],
}));

const StyledBody = styled(Stack)(({ theme }) => ({
  padding: theme.spacing(2),
  gap: theme.spacing(1),
}));

const StyledChips = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: theme.spacing(0.5),
}));

const StyledChip = styled(Chip)(() => ({
  height: 'auto',
  backgroundColor: appColors.neutral[100],
  color: appColors.neutral[600],
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.medium,
  textTransform: 'uppercase',
  '& .MuiChip-label': {
    padding: '0.125rem 0.5rem',
  },
}));

const StyledTitle = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.base,
  fontWeight: appColors.common.fontWeight.semiBold,
  color: appColors.neutral[900],
  lineHeight: appColors.common.lineHeight.tight,
  overflowWrap: 'anywhere',
}));

const StyledSummary = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[600],
  lineHeight: appColors.common.lineHeight.tight,
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 4,
  overflow: 'hidden',
}));

const StyledUrl = styled(Typography)(() => ({
  fontFamily: appColors.common.fontFamilyMono,
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[600],
  overflowWrap: 'anywhere',
}));

const StyledDates = styled('dl')(({ theme }) => ({
  margin: theme.spacing(0.5, 0, 0),
  display: 'grid',
  gridTemplateColumns: 'max-content 1fr',
  columnGap: theme.spacing(2),
  rowGap: theme.spacing(0.5),
  fontFamily: appColors.common.fontFamily,
  fontSize: appColors.common.fontSize.small,
}));

const StyledDateLabel = styled('dt')(() => ({
  margin: 0,
  color: appColors.common.colors.textSecondary,
}));

const StyledDateValue = styled('dd')(() => ({
  margin: 0,
  color: appColors.neutral[900],
  fontWeight: appColors.common.fontWeight.medium,
}));

const StyledLink = styled(Link)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  alignSelf: 'flex-start',
  marginTop: theme.spacing(0.5),
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.semiBold,
  color: appColors.common.colors.accent,
  '& svg': {
    fontSize: appColors.common.fontSize.small,
  },
}));

export const DocumentHeader = ({
  document,
  textContent = appContent.contentPage,
}: DocumentHeaderProps): JSX.Element => {
  const dates = [
    { label: textContent.firstSeenLabel, value: formatDocumentDate(document.created), raw: document.created },
    { label: textContent.lastFetchedLabel, value: formatDocumentDate(document.fetched), raw: document.fetched },
    { label: textContent.enrichedLabel, value: formatUnixDate(getLatestEnrichment(document.enriched)) },
  ].filter(date => date.value);
  const chips = [document.type, document.language].filter((chip): chip is string => Boolean(chip));

  return (
    <StyledCard component="section" aria-label={document.title ?? toReadableUrl(document.url)}>
      {document.primaryImage && (
        <StyledImage
          src={document.primaryImage}
          alt={textContent.imageAlt}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
      <StyledBody>
        {chips.length > 0 && (
          <StyledChips>
            {chips.map(chip => (
              <StyledChip key={chip} label={chip} size="small" />
            ))}
          </StyledChips>
        )}
        <StyledTitle variant="h3">{document.title ?? toReadableUrl(document.url)}</StyledTitle>
        {document.summary && <StyledSummary title={document.summary}>{document.summary}</StyledSummary>}
        <StyledUrl>{document.url}</StyledUrl>
        {dates.length > 0 && (
          <StyledDates>
            {dates.map(date => (
              <React.Fragment key={date.label}>
                <StyledDateLabel>{date.label}</StyledDateLabel>
                <StyledDateValue title={date.raw}>{date.value}</StyledDateValue>
              </React.Fragment>
            ))}
          </StyledDates>
        )}
        <StyledLink
          href={getLyticsDocumentUrl(document.url)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={textContent.openInLyticsAriaLabel}>
          {textContent.openInLytics}
          <OpenInNew aria-hidden="true" />
        </StyledLink>
      </StyledBody>
    </StyledCard>
  );
};

export default DocumentHeader;
