/**
 * ⚠️  DEPRECATED — kept for backward compatibility only.
 * All new code must import directly from 'src/config/api'.
 *
 * This file re-exports everything from the centralized config
 * so existing imports continue to work without modification.
 */
export {
  API_BASE_URL,
  ENDPOINTS,
  REQUEST_TIMEOUT_MS as TIMEOUT,
} from '../../config/api';
