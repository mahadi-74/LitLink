import { auth } from './firebase';

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const user = auth.currentUser;
  const headers = new Headers(options.headers);
  
  if (user) {
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  headers.set('Content-Type', 'application/json');

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`API error: ${response.statusText}`);
  }

  return response.json();
}
