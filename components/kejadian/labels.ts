export const INCIDENT_LABEL = {
  kelahiran: "Kelahiran",
  kematian: "Kematian",
  pendatang: "Pendatang baru",
  pindah: "Pindah",
} as const;

export const INCIDENT_OPTIONS = (Object.keys(INCIDENT_LABEL) as (keyof typeof INCIDENT_LABEL)[]).map((value) => ({
  value,
  label: INCIDENT_LABEL[value],
}));
