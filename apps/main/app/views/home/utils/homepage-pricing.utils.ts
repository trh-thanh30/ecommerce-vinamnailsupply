type HomepagePricingTier = 'GUEST' | 'MEMBER' | 'WHOLESALE';

type HomepagePricingVisibilityInput = {
  hasClientMounted: boolean;
  hasSession: boolean;
  pricingTier: HomepagePricingTier;
  hasHomepageData: boolean;
  isFetching: boolean;
};

export function shouldHidePublicHomepageProducts({
  hasClientMounted,
  hasSession,
  pricingTier,
  hasHomepageData,
  isFetching,
}: HomepagePricingVisibilityInput): boolean {
  if (!hasClientMounted) return true;

  // A refresh-token cookie can exist before Zustand restores the user. During
  // that window, GUEST data is not safe to render because the session may be
  // entitled to salon pricing.
  if (hasSession && pricingTier === 'GUEST') return true;

  return !hasHomepageData && (pricingTier !== 'GUEST' || isFetching);
}
