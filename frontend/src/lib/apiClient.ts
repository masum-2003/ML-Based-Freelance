import axios from "axios";

/**
 * Central axios instance for all API requests.
 * The base URL is read from the VITE_API_URL environment variable,
 * so switching environments (dev → staging → production) requires
 * only a single config change.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL as string,
});

/**
 * Constructs the full URL for a gig/profile image.
 * New uploads store a full Cloudinary URL (https://res.cloudinary.com/…),
 * so we return it as-is. Legacy paths (e.g. "uploads/gigs/foo.png") still
 * fall back to the backend's /gigs/image/ endpoint.
 */
export const getImageUrl = (imagePath: string): string => {
  if (!imagePath) return "";
  if (imagePath.startsWith("http")) return imagePath;
  return `${import.meta.env.VITE_API_URL}/gigs/image/${imagePath.split("/").pop()}`;
};

/** Re-exported for convenient narrowing of caught errors without a separate axios import. */
export const isAxiosError = axios.isAxiosError;

export default apiClient;
