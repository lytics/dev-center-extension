import React, { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import ProfileHeader from '@root/src/pages/sidepanel/sections/profile/ProfileHeader';
import AudienceMembership from '@root/src/pages/sidepanel/sections/profile/AudienceMembership';
import ContentRecommendations from '@root/src/pages/sidepanel/sections/profile/ContentRecommendations';
import Attributes from '@root/src/pages/sidepanel/sections/profile/Attributes';
import BehaviorMetrics from '@root/src/pages/sidepanel/sections/profile/BehaviorMetrics';
import Interests from '@root/src/pages/sidepanel/sections/profile/Interests';
import ProfileMetadata from '@root/src/pages/sidepanel/sections/profile/ProfileMetadata';
import { getProfileAttributes } from '@root/src/pages/sidepanel/utils/profileAttributes';
interface ProfileSummaryTabProps {
  profile: any;
  /** The account ID from the tag's config, for content recommendations. */
  accountId?: string;
}

const ProfileSummary: React.FC<ProfileSummaryTabProps> = ({ profile, accountId }) => {
  const [hasContent, setHasContent] = useState(false);
  const [scores, setScores] = useState([]);

  const appendScore = (scoresArray, profileData, propertyName, label) => {
    const propertyValue = profileData?.user?.[propertyName];

    if (propertyValue) {
      return [
        ...scoresArray,
        {
          label: label,
          value: propertyValue / 100,
        },
      ];
    }

    return scoresArray;
  };

  useEffect(() => {
    // populate content (for Interests component)
    if (profile?.data?.user?.lytics_content) {
      setHasContent(true);
    } else {
      setHasContent(false);
    }

    // populate scores (for Behavior component)
    let updatedScores = [];
    updatedScores = appendScore(updatedScores, profile.data, 'score_consistency', 'Consistency');
    updatedScores = appendScore(updatedScores, profile.data, 'score_frequency', 'Frequency');
    updatedScores = appendScore(updatedScores, profile.data, 'score_intensity', 'Intensity');
    updatedScores = appendScore(updatedScores, profile.data, 'score_maturity', 'Maturity');
    updatedScores = appendScore(updatedScores, profile.data, 'score_momentum', 'Momentum');
    updatedScores = appendScore(updatedScores, profile.data, 'score_propensity', 'Propensity');
    updatedScores = appendScore(updatedScores, profile.data, 'score_quantity', 'Quantity');
    updatedScores = appendScore(updatedScores, profile.data, 'score_recency', 'Recency');
    updatedScores = appendScore(updatedScores, profile.data, 'score_volatility', 'Volatility');
    setScores(updatedScores);
  }, [profile]);

  const lastUpdatedText = useMemo(() => {
    const modified = profile?.data?.user?._modified;
    if (!modified) return 'Unknown';

    const updatedTime = new Date(modified);
    const now = new Date();
    const diffMs = now.getTime() - updatedTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min. ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

    return updatedTime.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [profile?.data?.user?._modified]);

  const attributes = useMemo(() => getProfileAttributes(profile?.data?.user), [profile?.data?.user]);

  // tagLink adds the visitor's _uid to the profile it sends
  const rawVisitorId = profile?.data?._uid ?? profile?.data?.user?._uid;
  const visitorId = typeof rawVisitorId === 'string' && rawVisitorId !== '' ? rawVisitorId : undefined;

  const audiences = useMemo<string[]>(() => {
    const segments = profile?.data?.user?.segments;
    return Array.isArray(segments) ? segments : [];
  }, [profile?.data?.user?.segments]);

  const interestsArray = useMemo(() => {
    const lyticsContent = profile?.data?.user?.lytics_content;
    if (!lyticsContent || typeof lyticsContent !== 'object') return [];

    return Object.entries(lyticsContent).map(([label, value]) => ({
      label,
      value: Math.round((typeof value === 'number' ? value : 0) * 100),
    }));
  }, [profile?.data?.user?.lytics_content]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        paddingTop: '0.75rem',
        gap: '0.75rem',
        overflow: 'auto',
      }}>
      {/* Profile completeness is not passed: profiles have no completeness data to show. */}
      <ProfileHeader
        lyticsId={profile?.data?.user?._id || 'Unknown'}
        lastUid={profile?.data?.user?._uid || profile?.data?._uid || 'Unknown'}
      />

      <AudienceMembership audiences={audiences} />

      <Attributes attributes={attributes} />

      {scores.length > 0 && (
        <BehaviorMetrics
          metrics={scores.map(score => ({
            label: score.label,
            value: Math.round(score.value * 100),
          }))}
        />
      )}

      <Interests hasData={hasContent} interests={interestsArray} />

      <ContentRecommendations accountId={accountId} uid={visitorId} />

      <ProfileMetadata lastUpdated={lastUpdatedText} />
    </Box>
  );
};

export default ProfileSummary;
