import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 20000,
});

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || (error?.code === 'ECONNABORTED' ? 'Request timed out' : error?.message) || fallback;

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    if (
      status === 401 &&
      onUnauthorized &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/google') &&
      !url.includes('/auth/me')
    ) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

export default api;
