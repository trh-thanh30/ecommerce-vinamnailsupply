export const STORE_TIME_ZONE = 'Europe/London';

export const formatDate = (
  dateString: string | number | Date,
  options?: { showTime?: boolean },
) => {
  const { showTime = false } = options || {};
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: STORE_TIME_ZONE,
    ...(showTime && { hour: '2-digit', minute: '2-digit', hour12: false }),
  });
};
