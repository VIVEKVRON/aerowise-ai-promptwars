export interface FamilyProfile {
  family_name: string;
  members_count: number;
  children_count: number;
  seniors_count: number;
  sensitivities: string[];
  commute_mode: string;
  child_name: string;
}

export interface SensorNode {
  id: string;
  name: string;
  aqi: number;
  pm25: number;
  kind: "sensor" | "ev_shuttle";
  x: number;
  y: number;
  status: string;
}

export interface AqiData {
  city: string;
  label: string;
  aqi: number;
  pm25: number;
  pm10: number;
  status: string;
  alert_level: "moderate" | "poor" | "severe";
  source: "preset" | "open-meteo";
  updated_at: string;
  standard_exposure_ug_m3: number;
  sensors: SensorNode[];
}

export interface RoutineItem {
  id: string;
  time: string;
  slot_label: string;
  title: string;
  subtitle: string;
  icon: "home" | "train" | "wind" | "car";
  enabled: boolean;
  co2_kg: number;
  pm25_reduction_pct: number;
  eco_points: number;
  exposure_ug_m3: number;
}

export interface IndoorHack {
  id: string;
  title: string;
  summary: string;
  tag: string;
  icon: "fan" | "cooking" | "plant";
  steps: string[];
}

export interface LifestyleSwap {
  id: string;
  category: string;
  standard_title: string;
  standard_metrics: string;
  aerowise_title: string;
  aerowise_metrics: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: "gemini" | "fallback";
}
