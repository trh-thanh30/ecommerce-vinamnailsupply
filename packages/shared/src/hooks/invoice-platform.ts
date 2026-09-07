export type PlatformInfo = {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
};

export function isIosDevice(info?: PlatformInfo): boolean {
  const platformInfo = info ?? {
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    platform: typeof navigator !== 'undefined' ? navigator.platform : '',
    maxTouchPoints: typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0,
  };

  return (
    /iPad|iPhone|iPod/.test(platformInfo.userAgent) ||
    (platformInfo.platform === 'MacIntel' && platformInfo.maxTouchPoints > 1)
  );
}

export function isMobileDevice(info?: PlatformInfo): boolean {
  const platformInfo = info ?? {
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    platform: typeof navigator !== 'undefined' ? navigator.platform : '',
    maxTouchPoints: typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0,
  };

  return isIosDevice(platformInfo) || /Android/i.test(platformInfo.userAgent);
}
