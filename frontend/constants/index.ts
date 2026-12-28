const rawApiUrl = (process.env.EXPO_PUBLIC_API_URL || '').trim();

if (!rawApiUrl) {
  console.warn('EXPO_PUBLIC_API_URL is not set. API requests will fail until configured.');
}

const isLocalHost = /^(localhost|127\.0\.0\.1|10\.0\.2\.2|192\.168\.)/.test(rawApiUrl);
const API_URL = rawApiUrl
  ? (rawApiUrl.startsWith('http://') || rawApiUrl.startsWith('https://')
      ? rawApiUrl
      : `${isLocalHost ? 'http' : 'https'}://${rawApiUrl}`)
  : '';

export { API_URL };