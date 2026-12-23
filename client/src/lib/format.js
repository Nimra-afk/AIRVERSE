// Shared date formatting for the director pages.

export const formatDay = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-PK', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'TBA';

export const formatTime = (value) =>
  value
    ? new Date(value).toLocaleTimeString('en-PK', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-PK', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'Not set';