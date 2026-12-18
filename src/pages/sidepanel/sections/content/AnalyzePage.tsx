import React, { useId, useState } from 'react';
import { Box, Button, Link, Stack, TextField, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { useQueryClient } from '@tanstack/react-query';
import { isPast, parseISO } from 'date-fns';
import {
  getTokenProblem,
  TokenAccountMismatchError,
  TokenProblem,
} from '@root/src/pages/sidepanel/api/lyticsAccountApi';
import { AnalyzeProblem, getAnalyzeProblem } from '@root/src/pages/sidepanel/api/lyticsContentApi';
import { contentDocumentQueryKey } from '@root/src/pages/sidepanel/hooks/query-hooks/useContentDocument';
import { useAnalyzePage, useConnectLyticsToken, useLyticsToken } from '@root/src/pages/sidepanel/hooks/useLyticsToken';
import { fillTemplate, formatDocumentDate } from '@root/src/pages/sidepanel/utils/contentFormat';
import { LYTICS_APP_URL } from '@root/src/shared/lyticsUrls';
import { lyticsTokenStore, LyticsTokenConnection } from '@root/src/shared/storages/tokenStorage';
import { appColors } from '@root/src/theme/palette';
import { appContent, TextContent } from '@root/src/shared/content/appContent';

/** The Lytics app's page for creating API tokens. */
export const LYTICS_TOKENS_URL = `${LYTICS_APP_URL}/vault/security/tokens`;

type AnalyzePageText = TextContent<typeof appContent.analyzePage>;
type MessageTone = 'pass' | 'fail';

interface AnalyzePageProps {
  /** The account ID from the tag's config (`cid[0]`). */
  accountId: string;
  /** The URL of the page in the current tab. */
  pageUrl: string;
  /** Whether Lytics already has a document for the page. */
  isInIndex: boolean;
  textContent?: AnalyzePageText;
}

const TOKEN_PROBLEM_TEXT: Record<TokenProblem, keyof AnalyzePageText['tokenProblems']> = {
  rejected: 'rejected',
  'no-permission': 'noPermission',
  'other-account': 'otherAccount',
  unverifiable: 'unverifiable',
  failed: 'failed',
};

const ANALYZE_PROBLEM_TEXT: Record<AnalyzeProblem, keyof AnalyzePageText['analyzeProblems']> = {
  'unsupported-url': 'unsupportedUrl',
  'not-enabled': 'notEnabled',
  rejected: 'rejected',
  'no-permission': 'noPermission',
  refused: 'refused',
  failed: 'failed',
};

const MESSAGE_COLORS: Record<MessageTone, string> = {
  pass: appColors.common.colors.status.pass,
  fail: appColors.common.colors.status.fail,
};

const StyledCard = styled(Box)(({ theme }) => ({
  width: '100%',
  padding: theme.spacing(3, 2),
  backgroundColor: appColors.common.white,
  borderRadius: theme.spacing(1.5),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.25),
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

const StyledMessage = styled(Typography, { shouldForwardProp: prop => prop !== 'tone' })<{ tone: MessageTone }>(
  ({ tone }) => ({
    fontSize: appColors.common.fontSize.small,
    fontWeight: appColors.common.fontWeight.semiBold,
    lineHeight: appColors.common.lineHeight.tight,
    color: MESSAGE_COLORS[tone],
    overflowWrap: 'anywhere',
  }),
);

const StyledActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

const StyledForm = styled('form')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.25),
}));

const StyledPrimaryButton = styled(Button)(({ theme }) => ({
  backgroundColor: appColors.common.colors.accent,
  color: appColors.common.white,
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.semiBold,
  textTransform: 'none',
  borderRadius: theme.spacing(1),
  padding: theme.spacing(0.75, 2),
  '&:hover': {
    backgroundColor: appColors.common.colors.accent,
  },
  '&.Mui-disabled': {
    backgroundColor: appColors.neutral[100],
    color: appColors.neutral[600],
  },
}));

const StyledTextButton = styled(Button)(() => ({
  color: appColors.common.colors.accent,
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.semiBold,
  textTransform: 'none',
}));

const StyledLink = styled(Link)(() => ({
  fontSize: appColors.common.fontSize.small,
  fontWeight: appColors.common.fontWeight.semiBold,
  color: appColors.common.colors.accent,
  alignSelf: 'flex-start',
}));

const StyledFooter = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
  paddingTop: theme.spacing(1),
  borderTop: `1px solid ${appColors.neutral[100]}`,
}));

const StyledFooterText = styled(Stack)(({ theme }) => ({
  flex: 1,
  minWidth: 0,
  gap: theme.spacing(0.25),
}));

const tokenProblemText = (error: Error, textContent: AnalyzePageText): string => {
  if (error instanceof TokenAccountMismatchError) {
    return error.tokenAccountName
      ? fillTemplate(textContent.tokenProblems.otherAccount, { account: error.tokenAccountName })
      : textContent.tokenProblems.otherAccountUnnamed;
  }
  return textContent.tokenProblems[TOKEN_PROBLEM_TEXT[getTokenProblem(error)]];
};

const analyzeProblemText = (error: Error, textContent: AnalyzePageText): string =>
  fillTemplate(textContent.analyzeProblems[ANALYZE_PROBLEM_TEXT[getAnalyzeProblem(error)]], {
    message: error.message,
  });

/**
 * Has Lytics analyze the page in the current tab now, with an API token the user connects for the page's
 * account. The token is checked against Lytics first and kept only if it acts on that account.
 */
export const AnalyzePage = ({
  accountId,
  pageUrl,
  isInIndex,
  textContent = appContent.analyzePage,
}: AnalyzePageProps): JSX.Element | null => {
  const queryClient = useQueryClient();
  const { isLoading, connection } = useLyticsToken(accountId);
  const connect = useConnectLyticsToken(accountId);
  const analyze = useAnalyzePage(accountId, pageUrl);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const tokenFieldId = useId();

  if (isLoading) return null;

  const handleConnect = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = tokenInput.trim();
    if (!token) return;
    connect.mutate(token, {
      onSuccess: () => {
        setTokenInput('');
        setIsFormOpen(false);
      },
    });
  };

  const handleCancel = () => {
    setTokenInput('');
    setIsFormOpen(false);
    connect.reset();
  };

  const handleDisconnect = () => {
    analyze.reset();
    lyticsTokenStore.disconnect(accountId);
  };

  const handleCheckAgain = () => {
    queryClient.invalidateQueries({ queryKey: contentDocumentQueryKey(accountId, pageUrl) });
  };

  const renderExpiry = (expires?: string): JSX.Element | null => {
    const date = formatDocumentDate(expires);
    if (!expires || !date) return null;
    return isPast(parseISO(expires)) ? (
      <StyledMessage role="alert" tone="fail">
        {fillTemplate(textContent.expiredOn, { date })}
      </StyledMessage>
    ) : (
      <StyledText>{fillTemplate(textContent.expiresOn, { date })}</StyledText>
    );
  };

  const renderConnected = ({ token, accountName, expires }: LyticsTokenConnection): JSX.Element => (
    <>
      <StyledActions>
        <StyledPrimaryButton
          variant="contained"
          disableElevation
          disabled={analyze.isPending}
          onClick={() => analyze.mutate(token)}>
          {analyze.isPending
            ? textContent.analyzingLabel
            : isInIndex
              ? textContent.reanalyzeLabel
              : textContent.analyzeLabel}
        </StyledPrimaryButton>
        {analyze.isSuccess && (
          <StyledTextButton size="small" onClick={handleCheckAgain}>
            {textContent.checkAgainLabel}
          </StyledTextButton>
        )}
      </StyledActions>
      {analyze.isSuccess && (
        <StyledMessage role="status" tone="pass">
          {textContent.analyzedMessage}
        </StyledMessage>
      )}
      {analyze.isError && (
        <StyledMessage role="alert" tone="fail">
          {analyzeProblemText(analyze.error, textContent)}
        </StyledMessage>
      )}
      <StyledFooter>
        <StyledFooterText>
          <StyledText>
            {accountName
              ? fillTemplate(textContent.connectedAs, { account: accountName })
              : textContent.connectedAsUnnamed}
          </StyledText>
          {renderExpiry(expires)}
        </StyledFooterText>
        <StyledTextButton size="small" onClick={handleDisconnect}>
          {textContent.disconnectLabel}
        </StyledTextButton>
      </StyledFooter>
    </>
  );

  const renderConnectForm = (): JSX.Element => (
    <StyledForm onSubmit={handleConnect}>
      <TextField
        id={tokenFieldId}
        type="password"
        size="small"
        fullWidth
        autoComplete="off"
        label={textContent.tokenFieldLabel}
        helperText={textContent.tokenHelp}
        value={tokenInput}
        onChange={event => setTokenInput(event.target.value)}
      />
      <StyledLink href={LYTICS_TOKENS_URL} target="_blank" rel="noopener noreferrer">
        {textContent.createTokenLinkText}
      </StyledLink>
      {connect.isError && (
        <StyledMessage role="alert" tone="fail">
          {tokenProblemText(connect.error, textContent)}
        </StyledMessage>
      )}
      <StyledActions>
        <StyledPrimaryButton
          type="submit"
          variant="contained"
          disableElevation
          disabled={!tokenInput.trim() || connect.isPending}>
          {connect.isPending ? textContent.connectingLabel : textContent.connectSubmitLabel}
        </StyledPrimaryButton>
        <StyledTextButton type="button" onClick={handleCancel}>
          {textContent.cancelLabel}
        </StyledTextButton>
      </StyledActions>
    </StyledForm>
  );

  const renderDisconnected = (): JSX.Element =>
    isFormOpen ? (
      renderConnectForm()
    ) : (
      <>
        <StyledText>{textContent.connectPrompt}</StyledText>
        <StyledActions>
          <StyledTextButton onClick={() => setIsFormOpen(true)}>{textContent.connectLabel}</StyledTextButton>
        </StyledActions>
      </>
    );

  return (
    <StyledCard component="section" aria-label={textContent.title}>
      <StyledTitle variant="h3">{textContent.title}</StyledTitle>
      <StyledText>{isInIndex ? textContent.knownPageDescription : textContent.newPageDescription}</StyledText>
      {connection ? renderConnected(connection) : renderDisconnected()}
    </StyledCard>
  );
};

export default AnalyzePage;
