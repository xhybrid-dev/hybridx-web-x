// The two versions of January Reset, and where their files are. One magnet
// (`january_reset` in magnets.ts) serves both: the visitor's choice travels as
// the form's `version` field, and is checked here before anything uses it.

export const RESET_VERSIONS = ['home', 'gym'] as const;
export type ResetVersion = (typeof RESET_VERSIONS)[number];

export const RESET_FILES: Record<ResetVersion, { phone: string; a4: string }> = {
  home: { phone: '/january-reset/january-reset-home.pdf', a4: '/january-reset/january-reset-home-a4.pdf' },
  gym: { phone: '/january-reset/january-reset-gym.pdf', a4: '/january-reset/january-reset-gym-a4.pdf' },
};

/** Only the two known versions; anything else, including nothing, is null. */
export function parseResetVersion(value: unknown): ResetVersion | null {
  return RESET_VERSIONS.find((v) => v === value) ?? null;
}

/** The page the email's button opens: that version's phone and A4 files. */
export function resetDownloadPath(version: ResetVersion): string {
  return `/january-reset/download?v=${version}`;
}
