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

  const contentType = response.headers.get('content-type') || '';

  if (!response.ok) {
    let message = `Unable to complete this request (${response.status}).`;
    if (contentType.includes('application/json')) {
      try {
        const data = await response.json();
        if (data?.error) message = data.error;
      } catch {
        // fall through to default message
      }
    }
    throw new Error(message);
  }

  if (!contentType.includes('application/json')) {
    throw new Error('Unable to reach the LitLink server right now. Please try again in a moment.');
  }

  try {
    return await response.json();
  } catch {
    throw new Error('Received an unexpected response from the server. Please try again.');
  }
}

export async function geocodeAddress(address: string): Promise<{lat: number, lng: number} | null> {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`);
    if (!response.ok) return null;
    const data = await response.json();
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }
    return null;
  } catch (error) {
    console.error("Geocoding error", error);
    return null;
  }
}

export async function getNotifications() {
  return apiFetch('/api/notifications');
}

export async function markNotificationRead(id: string) {
  return apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
}

export async function deleteNotification(id: string) {
  return apiFetch(`/api/notifications/${id}`, { method: 'DELETE' });
}

export async function getMyRequests() {
  return apiFetch('/api/requests');
}

export async function updateRequestStatus(requestId: string, status: 'APPROVED' | 'REJECTED' | 'RETURNED') {
  return apiFetch(`/api/requests/${requestId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
}

// Admin Panel API
export async function getPendingBooks() {
  return apiFetch('/api/admin/books/pending');
}

export async function approveBook(id: string) {
  return apiFetch(`/api/admin/books/${id}/approve`, { method: 'PATCH' });
}

export async function deleteBook(id: string) {
  return apiFetch(`/api/admin/books/${id}`, { method: 'DELETE' });
}
