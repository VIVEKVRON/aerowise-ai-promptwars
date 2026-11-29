export const STORAGE_KEYS = {
  PROFILE: "aerowise_family_profile_v1",
  ROUTINES: "aerowise_routines_v1",
  CITY: "aerowise_city_v1",
} as const;

export const EXPLAIN_DEBOUNCE_MS = 600;

export const PRESET_CITY_OPTIONS = [
  { key: "New Delhi", label: "New Delhi, NCR", badge: "AQI 418 • Severe" },
  { key: "Bengaluru", label: "Bengaluru", badge: "AQI 112 • Moderate" },
  { key: "Mumbai", label: "Mumbai", badge: "AQI 186 • Poor" },
] as const;

export const SENSITIVITY_OPTIONS = ["Asthma", "Child", "Senior", "Allergies", "Cardiac"] as const;

export const COMMUTE_OPTIONS = [
  "Metro + Shared EV",
  "Electric Scooter",
  "Carpool EV",
  "Work From Home",
] as const;

export const INITIAL_IMPACT_EXPLANATION =
  "By shifting transit & indoor ventilation timing, your family reduced respiratory risk by 74% and local emissions by 6.8 kg CO₂ today.";
