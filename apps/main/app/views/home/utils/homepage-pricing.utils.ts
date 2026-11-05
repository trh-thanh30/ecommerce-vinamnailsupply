type HomepagePricingTier = 'GUEST' | 'MEMBER' | 'WHOLESALE';

type HomepagePricingVisibilityInput = {
  hasClientMounted: boolean;
  hasSession: boolean;
  pricingTier: HomepagePricingTier;
  hasHomepageData: boolean;
};

export function shouldHidePublicHomepageProductPrices({
  hasClientMounted,
  hasSession,
  pricingTier,
  hasHomepageData,
}: HomepagePricingVisibilityInput): boolean {
  // Product identity, imagery and stock are safe to render from the public
  // server snapshot. Only defer prices until the browser can establish the
  // current pricing tier.
  if (!hasClientMounted) return true;

  if (!hasSession) return false;

  // A refresh-token cookie can exist before Zustand restores the user. During
  // that window the account may be entitled to salon pricing.
  if (pricingTier === 'GUEST') return true;

  return !hasHomepageData;
}
