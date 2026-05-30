/* Offline Umm al-Qura mappings for Gregorian 2026.
   The compact source periods are expanded into the requested JSON-style object
   at load time so the browser never needs an online conversion service. */
const hijri2026Periods = [
  ["2026-01-01", 12, "Rajab", 1447], ["2026-01-20", 1, "Sha'ban", 1447],
  ["2026-02-18", 1, "Ramadan", 1447], ["2026-03-20", 1, "Shawwal", 1447],
  ["2026-04-18", 1, "Dhu al-Qidah", 1447], ["2026-05-18", 1, "Dhu al-Hijjah", 1447],
  ["2026-06-16", 1, "Muharram", 1448], ["2026-07-15", 1, "Safar", 1448],
  ["2026-08-14", 1, "Rabi I", 1448], ["2026-09-12", 1, "Rabi II", 1448],
  ["2026-10-12", 1, "Jumada I", 1448], ["2026-11-11", 1, "Jumada II", 1448],
  ["2026-12-10", 1, "Rajab", 1448], ["2027-01-01", 23, "Rajab", 1448]
];

const hijri2026 = {};
for (let periodIndex = 0; periodIndex < hijri2026Periods.length - 1; periodIndex += 1) {
  const [start, firstDay, month, year] = hijri2026Periods[periodIndex];
  const nextStart = hijri2026Periods[periodIndex + 1][0];
  const date = new Date(`${start}T00:00:00Z`);
  const nextDate = new Date(`${nextStart}T00:00:00Z`);
  let hijriDay = firstDay;
  while (date < nextDate && date.getUTCFullYear() === 2026) {
    hijri2026[date.toISOString().slice(0, 10)] = `${hijriDay} ${month} ${year}`;
    date.setUTCDate(date.getUTCDate() + 1);
    hijriDay += 1;
  }
}

const defaultConfig = {
  schemaVersion: 2,
  title: "Doctors' Vacation Timeline - 2026",
  subtitle: "Department Vacation Schedule",
  timelineStart: "2026-06-01",
  timelineEnd: "2026-09-30",
  options: { showReferences: true, showOldPlans: true, showHijri: false, showWeeklyGrid: false, compactMode: false },
  styles: {
    doctorVacation: { label: "Doctor vacation", color: "#2864dc", style: "solid" },
    oldPlan: { label: "Old plan", color: "#6b7a99", style: "outline" },
    referenceSaudi: { label: "Saudi school vacation", color: "#15845b", style: "striped" },
    referenceEgypt: { label: "Egypt school vacation", color: "#d98216", style: "striped" },
    customReference: { label: "Custom reference", color: "#7c4dcc", style: "striped" }
  },
  people: [
    { name: "Dr Yasser", ranges: [{ type: "doctorVacation", start: "2026-08-02", end: "2026-09-03", notes: "" }] },
    { name: "Dr Ismael", ranges: [
      { type: "doctorVacation", start: "2026-07-05", end: "2026-08-08", notes: "" },
      { type: "oldPlan", start: "2026-06-25", end: "2026-07-31", label: "Old: 25 Jun 2026 - 31 Jul 2026", notes: "Previous vacation plan" }
    ] },
    { name: "Dr Amr", ranges: [{ type: "doctorVacation", start: "2026-07-10", end: "2026-08-15", notes: "" }] },
    { name: "Dr Heba", ranges: [{ type: "doctorVacation", start: "2026-08-15", end: "2026-09-19", notes: "" }] }
  ],
  references: [
    { name: "Saudi School Summer Vacation", subtitle: "Madinah / Makkah / Jeddah / Taif", type: "referenceSaudi", start: "2026-07-02", end: "2026-08-29", notes: "" },
    { name: "Egypt School Summer Vacation", subtitle: "", type: "referenceEgypt", start: "2026-06-12", end: "2026-09-11", notes: "" }
  ]
};
