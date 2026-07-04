// API Configuration for mobile app
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://khata-api.vercel.app';

// Check if running in mobile/Capacitor environment
const isMobileApp = () => {
  if (typeof window === 'undefined') return false;

  // Check for Capacitor
  if ((window as unknown as { Capacitor?: unknown }).Capacitor) return true;

  // Check for file protocol (WebView)
  if (window.location.protocol === 'file:') return true;

  // Check for capacitor scheme
  if (window.location.protocol === 'capacitor:') return true;

  return false;
};

export const getApiUrl = (path: string) => {
  if (isMobileApp()) {
    // Mobile app - use absolute URL to remote server
    // Remove /store prefix as mobile build doesn't use basePath
    const apiPath = path.replace(/^\/store/, '');
    return `${API_BASE_URL}${apiPath}`;
  }

  // Web version - use relative path (includes /store basePath)
  return path;
};
