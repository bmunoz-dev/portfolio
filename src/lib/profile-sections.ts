export const PROFILE_SECTIONS = ["whoami", "stack", "availability", "drops"] as const;
export type ProfileSection = (typeof PROFILE_SECTIONS)[number];

/** One section of the hero as the API returns it: a two-line headline and free-form data for the revealed card. */
export type HeroSectionView = { headline: [string, string]; data: Record<string, unknown> };
