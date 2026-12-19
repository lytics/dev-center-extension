/**
 * Centralized content/text strings for the entire application
 * This file contains all user-facing text content to ensure consistency
 * and make it easier to maintain, update, or internationalize content.
 */

export const appContent = {
  // DisabledState Component
  disabledState: {
    toggleLabel: 'Enable Extension',
    title: 'Enable extension to analyze domains',
    description:
      "Activate the extension using the toggle at the top left. The current page will reload and you'll instantly gain access to the full developer toolkit if the domain has the Lytics tag installed.",
    documentationText: "If you haven't yet installed the Lytics tag, please refer to our Lytics JavaScript SDK",
    documentationLinkText: 'documentation',
    documentationSuffix: '.',
  },

  // EnabledState Component
  enabledState: {
    adBlockerNotice: 'Using an Ad Blocker? You may need to disable it temporarily to use this extension.',
    noSdkTitle: 'No Lytics SDK available for this domain',
    noSdkDescription:
      'The Lytics JavaScript SDK was not detected on this domain. To use this extension, you need to install the Lytics tag. Please refer to our',
    noSdkDocumentationText: 'Lytics JavaScript SDK documentation',
    noSdkSuffix: ' for installation instructions.',
  },

  // TopNavigation Component
  topNavigation: {
    enableLabel: 'Enable Extension',
    disableLabel: 'Disable Extension',
    helpAriaLabel: 'help',
    settingsAriaLabel: 'settings',
  },

  // Common/Shared Content
  common: {
    loading: 'Loading...',
    error: 'Something went wrong',
    retry: 'Retry',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
  },

  tagStatus: {
    title: 'Status',
    sdkInstalled: 'Lytics JavaScript SDK Installed',
    deprecatedVersion: 'You are using a deprecated version of the Lytics SDK',
    searchingForSdk: 'Searching for Lytics JavaScript SDK',
    notFoundMessage:
      "We have not been able to find the Lytics JavaScript SDK on this page. We'll continue checking but if you haven't yet installed the tag please refer to our",
    documentationLinkText: 'Lytics JavaScript SDK documentation',
    tableLabels: {
      accountId: 'Account ID',
      stream: 'Stream',
      cookieName: 'Cookie Name',
      profileKey: 'Profile Key',
      thirdPartyCookies: '3rd Party Cookies',
      enabled: 'Enabled',
      disabled: 'Disabled',
      defaultStream: 'default',
      Requestoday: 'Request Today',
    },
  },

  // RecentActivity Component (Status page)
  recentActivity: {
    title: 'Recent Activity',
    seeAllLabel: 'See all',
    emptyMessage: 'No activity yet',
  },

  // Future components can add their content here
  // Example:
  // emptyState: {
  //   title: 'No data available',
  //   description: 'There is no data to display at the moment.',
  // },

  // AutoDetectionIndicator Component
  autoDetection: {
    autoDetectedTitle: 'Auto-detected',
  },

  // BottomNavigation Component
  navigation: {
    status: 'Status',
    debug: 'Debug',
    profile: 'Profile',
    content: 'Content',
    personalization: 'Personalization',
  },

  // Section Headers
  sectionHeaders: {
    debug: 'Debug',
    profile: 'Profile',
    content: 'Content',
    personalization: 'Personalization',
  },

  // Tab Navigation Content
  profileTabs: {
    summary: 'Summary',
    details: 'Details',
  },

  debuggerTabs: {
    configuration: 'Configuration',
    activity: 'Activity',
  },

  personalizationTabs: {
    experiences: 'Active',
    legacyCampaigns: 'Legacy',
  },

  // Personalization Empty States
  personalizationEmptyStates: {
    noExperiences: 'No active Lytics managed experiences were found.',
    noLegacyCampaigns: 'Great news! No legacy campaigns detected',
    noLegacyCampaignsSubtext: "You're using the latest personalization framework",
  },

  // Lytics Request Type Descriptions
  lyticsRequestDescriptions: {
    'load-js-tag':
      'Loaded the core Lytics JavaScript SDK. Used for collecting data and surfacing the active visitors profile back to the browser.',
    'load-profile': 'Loaded the active visitors full profile from Lytics.',
    'collect-data': 'Collected data via jstag.send based on visitor activity.',
    'load-pathfora-tag': 'Loaded the Pathfora JavaScript SDK for advanced onsite personalization.',
    'load-pathfora-css':
      'Loaded the default Pathfora JavaScript SDK styles to ensure modals and inline widgets are styled correctly.',
    'load-experience-config': 'Loaded the experience configurations from the Lytics Experience Engine.',
    'load-campaign-config':
      'Loaded the legacy campaign configurations from Lytics. This feature is being deprecated. Reach out to support for additional guidance.',
  },

  // External Links
  externalLinks: {
    chromeExtensionDocs: 'https://www.contentstack.com/docs/lytics/chrome-extension',
  },

  // ProfileHeader Component
  profileHeader: {
    lyticsIdLabel: 'Lytics ID',
    lastUidLabel: 'Last _UID (Cookie)',
    completenessLabel: 'Profile Completeness',
    completeText: 'complete',
  },

  // AudienceMembership Component
  audienceMembership: {
    title: 'Audience Membership',
    emptyText: 'No audiences available for this profile.',
    chipAriaLabelSuffix: 'audience',
  },

  // Content page: the document Lytics keeps for the current page
  contentPage: {
    loadingLabel: "Loading this page's document",
    openInLytics: 'Open in Lytics',
    openInLyticsAriaLabel: 'Open this document in Lytics',
    imageAlt: "The page's main image",
    firstSeenLabel: 'First seen',
    lastFetchedLabel: 'Last fetched',
    enrichedLabel: 'Enriched',
    noAccountTitle: 'Waiting for the tag',
    noAccountBody: "The tag hasn't sent its config yet, so the Lytics account for this page isn't known.",
    notFoundTitle: 'Not in the Content Index',
    notFoundBody:
      'Lytics has no document for this page yet. It adds pages as it reads the URLs the tag collects, or you can analyze a URL from the Content Index.',
    contentIndexLinkText: 'Open the Content Index',
    unsupportedUrlTitle: "Lytics can't look up this page",
    unsupportedUrlBody:
      'Lytics keeps documents only for public web pages, so addresses such as localhost or ones with a port number have none.',
    unknownAccountTitle: "Lytics doesn't know this account",
    unknownAccountBody: "The account ID in the tag's config didn't match a Lytics account.",
    failedTitle: "Couldn't load this page's document",
    failedBody: "Lytics didn't answer as expected.",
    retryLabel: 'Try again',
  },

  // AnalyzePage Component: analyze the page with an API token connected for the account
  analyzePage: {
    title: 'Analyze this page',
    newPageDescription: 'Have Lytics fetch and analyze this page now, and add it to the Content Index.',
    knownPageDescription: "Have Lytics fetch and analyze this page again now, for example after you've changed it.",
    analyzeLabel: 'Analyze this page',
    reanalyzeLabel: 'Analyze again',
    analyzingLabel: 'Analyzing…',
    analyzedMessage: 'Lytics analyzed this page. It can take a minute for the changes to show here.',
    checkAgainLabel: 'Check again',
    changesTitle: 'What changed',
    newDocument: 'New to the Content Index.',
    noChanges: 'Nothing changed since Lytics last analyzed it.',
    fieldChanges: {
      title: { added: 'Title found: {value}', changed: 'New title: {value}', removed: 'No title anymore' },
      summary: { added: 'Description found', changed: 'Description changed', removed: 'No description anymore' },
      primaryImage: { added: 'Image found', changed: 'Image changed', removed: 'No image anymore' },
    },
    topicChanges: {
      added: 'New topics: {topics}',
      dropped: 'Dropped topics: {topics}',
      stronger: 'Stronger: {topics}',
      weaker: 'Weaker: {topics}',
    },
    moreTopics: '{topics} and {count} more',
    connectPrompt: 'This needs a Lytics API token for this account.',
    connectLabel: 'Connect a token',
    tokenFieldLabel: 'Lytics API token',
    tokenHelp:
      'Use a token with the Content Manager role and an expiry date. The extension keeps it until Chrome closes, sends it only to the Lytics API, and uses it only for this account.',
    createTokenLinkText: 'Create a token in Lytics',
    connectSubmitLabel: 'Connect',
    connectingLabel: 'Checking…',
    cancelLabel: 'Cancel',
    connectedAs: 'Using a token for {account}.',
    connectedAsUnnamed: 'Using a token for this account.',
    expiresOn: 'It expires {date}.',
    expiredOn: 'It expired {date}: disconnect it and connect a new one.',
    disconnectLabel: 'Disconnect',
    tokenProblems: {
      rejected:
        "Lytics didn't accept this token. Check that it's complete, and that it hasn't expired or been deleted.",
      noPermission:
        "This token can't read its account or the account's content settings, so the extension can't check which account it's for. Use one with the Content Manager role.",
      otherAccount: "This token is for {account}, not this page's account.",
      otherAccountUnnamed: "This token is for another account, not this page's account.",
      unverifiable:
        "Lytics didn't say which account this token is for, so the extension won't use it. A Content Manager token is checked against the account's supertopic configuration, and this account has none yet. An Admin token can always be checked.",
      failed: "Couldn't check the token. Try again.",
    },
    analyzeProblems: {
      unsupportedUrl: "Lytics can't analyze this page's address.",
      notEnabled: "Content isn't turned on for this account.",
      rejected:
        "Lytics didn't accept the token. It may have expired or been revoked: disconnect it and connect a new one.",
      noPermission: "This token can't change content. Use one with the Content Manager role.",
      refused: "Lytics didn't analyze this page: {message}",
      failed: "Couldn't analyze this page. Try again.",
    },
  },

  // ContentHealth Component: the checks the Lytics app runs on a document
  contentHealth: {
    title: 'Content health',
    readyHeadline: 'Ready to recommend.',
    allPassDetail: 'All {count} content checks pass.',
    oneProblemDetail: '{count} other checks pass.',
    manyProblemsHeadline: '{count} things to fix.',
    manyProblemsDetail: '{passed} of {total} checks pass.',
    waitingHeadline: 'Not checked yet.',
    waitingDetail: 'Checks run after Lytics first reads the page. Topics and the image appear once it has.',
    unreadableHeadline: "Lytics can't read this page.",
    unreadableDetail: "It stopped trying after the page failed to load, so the page's topics and image won't update.",
    checksLabel: 'Content checks',
    statusLabels: {
      pass: 'Passing',
      warn: 'Needs attention',
      fail: 'Failing',
    },
    checks: {
      fetched: 'Fetched',
      fetchedDetail: 'HTTP {status}',
      notFetched: 'Not fetched yet',
      fetchFailed: 'Fetch failed',
      fetchFailedDetail: 'Last answered {status}',
      couldNotConnect: "Couldn't connect",
      enriched: 'Enriched',
      enrichedDetail: 'By {sources}',
      notEnriched: 'Not enriched yet',
      imageFound: 'Image found',
      noImage: 'No image',
      topics: '{count} topics',
      oneTopic: '1 topic',
      noTopics: 'No topics',
      topicsEnough: 'Enough to recommend it',
      topicsTooFew: 'Recommendations work best with {min} or more',
      inCollections: 'In {count} collections',
      inOneCollection: 'In 1 collection',
      notInCollection: 'Not in any collection',
      description: 'Description',
      descriptionDetail: '{length} characters',
      shortDescription: 'Description is short ({length} characters)',
      noDescription: 'No description',
      descriptionHint: 'Aim for {min} or more characters',
    },
  },

  // Topics on the Content page (DocumentTopics component)
  documentTopics: {
    title: "What it's about",
    emptyMessage: "Lytics hasn't found topics for this page yet.",
    learnMoreText: 'Learn more',
    learnMoreUrl: 'https://www.contentstack.com/docs/lytics/topics-and-supertopics',
    learnMoreAriaLabel: 'Learn more about topics',
    topicsLabel: 'Topics',
    editHint: 'To add or remove topics, connect an API token in Analyze this page.',
    waitForAnalysis: 'You can edit topics once Lytics has saved the new analysis.',
    removeLabel: 'Remove {topic}',
    addFieldLabel: 'Add a topic',
    addLabel: 'Add',
    addingLabel: 'Adding…',
    problems: {
      unsupportedUrl: "Lytics can't edit this page's address.",
      notEnabled: "Content isn't turned on for this account.",
      rejected:
        "Lytics didn't accept the token. It may have expired or been revoked: disconnect it and connect a new one.",
      noPermission: "This token can't change content. Use one with the Content Manager role.",
      refused: "Lytics didn't change the topics: {message}",
      failed: "Couldn't change the topics. Try again.",
    },
  },

  // Whether Lytics has saved a change made from the Content page yet
  documentSaveStatus: {
    saving: 'Saving to the Content Index…',
    saved: 'Saved to the Content Index.',
    slow: "Lytics hasn't finished saving this to the Content Index. It can take a few minutes.",
  },

  // Collections on the Content page (shown with the AudienceMembership component)
  documentCollections: {
    title: 'Collections',
    emptyText: 'Not in any collection.',
    chipAriaLabelSuffix: 'collection',
  },

  // ContentRecommendations Component (Profile page)
  contentRecommendations: {
    title: 'Content Recommendations',
    description: 'What Lytics would recommend to this visitor now.',
    loadingLabel: 'Loading recommendations',
    emptyMessage: 'No recommendations for this visitor yet.',
    noAccount: "The tag hasn't sent its config yet, so the Lytics account to ask isn't known.",
    noVisitorId: "This profile has no visitor ID (_uid), so there's no one to ask Lytics about.",
    notEnabled: "Content recommendations aren't on for this account.",
    unauthorized:
      "This account doesn't take recommendation requests from the extension. It needs public access and public recommendations turned on, and an account that only allows its own domains turns away requests from anywhere else.",
    modelNotReady: "Lytics hasn't built recommendations for this account yet.",
    rateLimited: 'Lytics is getting too many requests. Try again in a minute.',
    unknownAccount: "The account ID in the tag's config didn't match a Lytics account.",
    failed: "Couldn't load recommendations.",
    retryLabel: 'Try again',
    confidenceLabel: 'Confidence',
    confidenceHint: "How closely the page matches this visitor's interests, from 0 to 1",
    visitedLabel: 'Visited',
    imageAlt: '',
    showAllLabel: 'Show all',
    showLessLabel: 'Show less',
    learnMoreText: 'Learn more',
    learnMoreUrl: 'https://www.contentstack.com/docs/lytics/guide-content-recommendations',
    learnMoreAriaLabel: 'Learn more about content recommendations',
  },

  // NoProfileState Component
  noProfile: {
    title: 'No profile yet',
    description: "The tag hasn't sent a profile for this visitor. It shows here as soon as the tag loads one.",
    preloadOffBefore: "This tag's config has",
    preloadSetting: 'entity.preload: false',
    preloadOffAfter: ", so it doesn't fetch the visitor's profile when the page loads.",
    preloadOffHintBefore: 'The profile shows here once the page calls',
    loadEntityCall: 'jstag.loadEntity()',
    preloadOffHintAfter: ', or after preload is turned on.',
  },

  // Attributes Component
  attributes: {
    title: 'Attributes',
    description:
      'You may have more attributes available for personalization. Review documentation on how to configure which attributes are surfaced to the web.',
    learnMoreText: 'Learn more',
    learnMoreUrl: 'https://www.contentstack.com/docs/lytics/developer-attributes',
    learnMoreAriaLabel: 'Learn more about configuring attributes',
    emptyMessage: 'This profile has no attributes shared with the web.',
    emptyValue: '—',
    showAllLabel: 'Show all',
    showLessLabel: 'Show less',
  },

  // BehaviorMetrics Component
  behaviorMetrics: {
    title: 'Behavior',
  },

  // Interests Component
  interests: {
    title: 'Interests',
    emptyMessage:
      'Interests are not currently shared for this account. You can share them to make them available in this tool.',
    learnMoreText: 'Learn more',
    learnMoreUrl: 'https://www.contentstack.com/docs/lytics/personalization-api#allowlist-fields-for-public-api',
    learnMoreAriaLabel: 'Learn more about sharing interests',
  },

  // ProfileMetadata Component
  profileMetadata: {
    lastUpdatedLabel: 'Profile Last Updated',
  },

  // TagActivity Component
  tagActivity: {
    clearLogsLabel: 'Clear Logs',
    emptyStateMessage:
      'No activity has been seen since extension activated. Please emit an event using jstag.send or refresh the page.',
  },
} as const;

// Type for accessing content with autocomplete
export type AppContent = typeof appContent;

/**
 * A content section's shape with its strings widened, so a component can be given other text of the same shape
 * (appContent's strings are literal types because of `as const`).
 */
export type TextContent<T> = { readonly [K in keyof T]: T[K] extends string ? string : TextContent<T[K]> };
