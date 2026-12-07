export const routes = {
  explore: '/',
  discussions: '/discussions',
  saved: '/saved',
  notifications: '/notifications',
  profile: '/profile',
  moderation: '/moderation',
} as const;

export type NavRoute = keyof typeof routes;
