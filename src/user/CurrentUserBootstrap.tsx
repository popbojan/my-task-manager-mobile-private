import { useCurrentUser } from '@/user/useCurrentUser';

/**
 * Loads GET /users/me after authentication and syncs timezone / device versions
 * via PATCH /users/me/preferences when they differ from the device.
 */
export default function CurrentUserBootstrap() {
  useCurrentUser();
  return null;
}
