import { z } from "zod";
import { ColorName, Fit } from "./enums";

/**
 * Progressive privacy-first user profile (docs/PRD.md §3 Pillar A & docs/TRD.md §5).
 * Tier 0 (`closet_only`) works 100% with zero personal photos.
 */
export const ProfileTier = z.enum(["closet_only", "metadata", "face_analysis", "full_body"]);
export type ProfileTier = z.infer<typeof ProfileTier>;

export const MannequinPreset = z.object({
  style: z.enum(["tailor_form", "silhouette"]).default("tailor_form"),
  frame: z.enum(["petite", "average", "tall", "curvy", "athletic"]).default("average"),
  tone: z.enum(["neutral", "light", "medium", "tan", "deep"]).default("neutral"),
});
export type MannequinPreset = z.infer<typeof MannequinPreset>;

/** Opt-in Tier 2: derived from face photo (raw selfie deleted immediately by default). */
export const FaceColourProfile = z.object({
  undertone: z.enum(["warm", "cool", "neutral", "olive"]),
  contrast: z.enum(["low", "medium", "high"]),
  seasonPalette: z.string().max(40),
  flatteringColors: z.array(ColorName).max(12),
  retainRawPhoto: z.boolean().default(false),
});
export type FaceColourProfile = z.infer<typeof FaceColourProfile>;

/** Opt-in Tier 3: abstract proportion & fit preferences (never judgmental labels). */
export const BodyFitProfile = z.object({
  preferredFits: z.array(Fit).default([]),
  waistPreference: z.enum(["low", "mid", "high", "any"]).default("any"),
  balanceHint: z
    .enum(["elongate", "define_waist", "relaxed_drape", "balanced"])
    .default("balanced"),
  retainReferencePhoto: z.boolean().default(false),
});
export type BodyFitProfile = z.infer<typeof BodyFitProfile>;

export const UserProfile = z.object({
  tier: ProfileTier.default("closet_only"),
  mannequin: MannequinPreset.default({ style: "tailor_form", frame: "average", tone: "neutral" }),
  faceColour: FaceColourProfile.nullable().default(null),
  bodyFit: BodyFitProfile.nullable().default(null),
  personalisationEnabled: z.boolean().default(true),
});
export type UserProfile = z.infer<typeof UserProfile>;
