import React, { useMemo, useState } from 'react';
import { Box, Button, IconButton, LinearProgress, Link, Stack, TextField, Typography } from '@mui/material';
import { Close } from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import {
  ADDED_TOPIC_RELEVANCE,
  ContentEditProblem,
  getContentEditProblem,
  toTopicLabel,
} from '@root/src/pages/sidepanel/api/lyticsContentApi';
import { getSaveState, useDocumentEdits, useEditTopic } from '@root/src/pages/sidepanel/hooks/useDocumentEdits';
import { useLyticsToken } from '@root/src/pages/sidepanel/hooks/useLyticsToken';
import SaveStatus from '@root/src/pages/sidepanel/sections/content/SaveStatus';
import { fillTemplate, getTopTopics } from '@root/src/pages/sidepanel/utils/contentFormat';
import { appColors } from '@root/src/theme/palette';
import { appContent, TextContent } from '@root/src/shared/content/appContent';
import { ContentDocument } from '@root/src/shared/models/contentModel';

/** How many topics the card shows. */
export const DOCUMENT_TOPICS_LIMIT = 20;

type DocumentTopicsText = TextContent<typeof appContent.documentTopics>;

interface DocumentTopicsProps {
  /** The account ID from the tag's config (`cid[0]`). */
  accountId: string;
  /** The URL of the page in the current tab. */
  pageUrl: string;
  document: ContentDocument;
  textContent?: DocumentTopicsText;
}

const PROBLEM_TEXT: Record<ContentEditProblem, keyof DocumentTopicsText['problems']> = {
  'unsupported-url': 'unsupportedUrl',
  'not-enabled': 'notEnabled',
  rejected: 'rejected',
  'no-permission': 'noPermission',
  refused: 'refused',
  failed: 'failed',
};

const StyledCard = styled(Box)(({ theme }) => ({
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

const StyledTitle = styled(Typography)(() => ({
  fontWeight: appColors.common.fontWeight.semiBold,
  fontSize: appColors.common.fontSize.base,
  color: appColors.neutral[900],
}));

const StyledText = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  color: appColors.neutral[600],
  lineHeight: appColors.common.lineHeight.tight,
}));

const StyledAlert = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.semiBold,
  lineHeight: appColors.common.lineHeight.tight,
  color: appColors.common.colors.status.fail,
  overflowWrap: 'anywhere',
}));

const StyledLink = styled(Link)(() => ({
  fontWeight: appColors.common.fontWeight.bold,
  fontSize: appColors.common.fontSize.small,
  color: appColors.common.colors.accent,
}));

const StyledList = styled('ul')(({ theme }) => ({
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
}));

const StyledTopic = styled('li')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.5),
}));

const StyledTopicHeader = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
  minHeight: theme.spacing(3),
}));

const StyledLabel = styled(Typography)(() => ({
  fontSize: appColors.common.fontSize.baseSmall,
  fontWeight: appColors.common.fontWeight.medium,
  color: appColors.neutral[900],
  overflowWrap: 'anywhere',
}));

const StyledRemoveButton = styled(IconButton)(({ theme }) => ({
  padding: theme.spacing(0.25),
  color: appColors.neutral[600],
  '& svg': {
    fontSize: appColors.common.fontSize.base,
  },
}));

const StyledProgress = styled(LinearProgress)(({ theme }) => ({
  width: '100%',
  height: theme.spacing(1),
  borderRadius: theme.spacing(0.5),
  backgroundColor: appColors.common.colors.accentLight,
  '& .MuiLinearProgress-bar': {
    backgroundColor: appColors.common.colors.accent,
    borderRadius: theme.spacing(0.5),
  },
}));

const StyledForm = styled('form')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

const StyledAddButton = styled(Button)(({ theme }) => ({
  backgroundColor: appColors.common.colors.accent,
  color: appColors.common.white,
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.semiBold,
  textTransform: 'none',
  borderRadius: theme.spacing(1),
  padding: theme.spacing(0.75, 2),
  flexShrink: 0,
  '&:hover': {
    backgroundColor: appColors.common.colors.accent,
  },
  '&.Mui-disabled': {
    backgroundColor: appColors.neutral[100],
    color: appColors.neutral[600],
  },
}));

const toPercent = (value: number): number => Math.round(Math.min(value, 1) * 100);

/**
 * What the page is about: its topics, strongest first. With an API token for the account, topics can be added
 * and removed. Each change shows at once, and the card says when Lytics has saved it to the Content Index.
 */
export const DocumentTopics = ({
  accountId,
  pageUrl,
  document,
  textContent = appContent.documentTopics,
}: DocumentTopicsProps): JSX.Element => {
  const { connection } = useLyticsToken(accountId);
  const { edits } = useDocumentEdits(accountId, pageUrl);
  const editTopic = useEditTopic(accountId, pageUrl);
  const [newTopic, setNewTopic] = useState('');

  const topics = useMemo(() => getTopTopics(document.topics, DOCUMENT_TOPICS_LIMIT), [document.topics]);
  const isAnalysisSaving = Boolean(edits.analyzed);
  const canEdit = Boolean(connection) && !isAnalysisSaving;
  const hasTopicEdits = Object.keys(edits.topics).length > 0;
  const newLabel = toTopicLabel(newTopic);

  const handleRemove = (label: string) => {
    if (!connection) return;
    editTopic.mutate({ token: connection.token, label, relevance: 0 });
  };

  const handleAdd = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!connection || !newLabel) return;
    editTopic.mutate(
      { token: connection.token, label: newLabel, relevance: ADDED_TOPIC_RELEVANCE },
      { onSuccess: () => setNewTopic('') },
    );
  };

  const renderHint = (): React.ReactNode => {
    if (!connection) return <StyledText>{textContent.editHint}</StyledText>;
    if (isAnalysisSaving) return <StyledText>{textContent.waitForAnalysis}</StyledText>;
    return null;
  };

  return (
    <StyledCard component="section" aria-label={textContent.title}>
      <StyledTitle variant="h3">{textContent.title}</StyledTitle>

      {topics.length > 0 ? (
        <StyledList aria-label={textContent.topicsLabel}>
          {topics.map(topic => {
            const percent = toPercent(topic.value);
            return (
              <StyledTopic key={topic.label}>
                <StyledTopicHeader>
                  <StyledLabel>{topic.label}</StyledLabel>
                  {canEdit && (
                    <StyledRemoveButton
                      size="small"
                      disabled={editTopic.isPending}
                      aria-label={fillTemplate(textContent.removeLabel, { topic: topic.label })}
                      onClick={() => handleRemove(topic.label)}>
                      <Close aria-hidden="true" />
                    </StyledRemoveButton>
                  )}
                </StyledTopicHeader>
                <StyledProgress variant="determinate" value={percent} aria-label={`${topic.label}: ${percent}%`} />
              </StyledTopic>
            );
          })}
        </StyledList>
      ) : (
        <StyledText>
          {textContent.emptyMessage}{' '}
          <StyledLink
            href={textContent.learnMoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={textContent.learnMoreAriaLabel}>
            {textContent.learnMoreText}
          </StyledLink>
        </StyledText>
      )}

      {canEdit && (
        <StyledForm onSubmit={handleAdd}>
          <TextField
            size="small"
            fullWidth
            autoComplete="off"
            label={textContent.addFieldLabel}
            value={newTopic}
            onChange={event => setNewTopic(event.target.value)}
          />
          <StyledAddButton
            type="submit"
            variant="contained"
            disableElevation
            disabled={!newLabel || editTopic.isPending}>
            {editTopic.isPending && editTopic.variables?.relevance ? textContent.addingLabel : textContent.addLabel}
          </StyledAddButton>
        </StyledForm>
      )}

      {editTopic.isError && (
        <StyledAlert role="alert">
          {fillTemplate(textContent.problems[PROBLEM_TEXT[getContentEditProblem(editTopic.error)]], {
            message: editTopic.error.message,
          })}
        </StyledAlert>
      )}
      {(hasTopicEdits || editTopic.isSuccess) && <SaveStatus state={getSaveState(hasTopicEdits, edits.since)} />}
      {renderHint()}
    </StyledCard>
  );
};

export default DocumentTopics;
