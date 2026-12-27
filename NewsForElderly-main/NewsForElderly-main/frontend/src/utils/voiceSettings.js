export const DEFAULT_VOICE_SETTINGS = Object.freeze({
  gender: "male",
  region: "north",
  speed: 1
});

const VALID_GENDERS = ["male", "female"];
const VALID_REGIONS = ["north", "central", "south"];

export function normalizeVoiceSettings(value = {}) {
  const gender = VALID_GENDERS.includes(value.gender)
    ? value.gender
    : DEFAULT_VOICE_SETTINGS.gender;
  const region = VALID_REGIONS.includes(value.region)
    ? value.region
    : DEFAULT_VOICE_SETTINGS.region;
  const rawSpeed = Number(value.speed ?? DEFAULT_VOICE_SETTINGS.speed);
  const speed = Number.isFinite(rawSpeed)
    ? Math.min(1.2, Math.max(0.8, rawSpeed))
    : DEFAULT_VOICE_SETTINGS.speed;

  return { gender, region, speed };
}

export function loadVoiceSettings() {
  try {
    const saved = localStorage.getItem("nang_voice_settings");
    return saved
      ? normalizeVoiceSettings(JSON.parse(saved))
      : { ...DEFAULT_VOICE_SETTINGS };
  } catch {
    return { ...DEFAULT_VOICE_SETTINGS };
  }
}

export function saveVoiceSettings(value) {
  const settings = normalizeVoiceSettings(value);
  try {
    localStorage.setItem("nang_voice_settings", JSON.stringify(settings));
  } catch {
    // Website vẫn sử dụng được trong trường hợp trình duyệt chặn localStorage.
  }
  return settings;
}
