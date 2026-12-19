import chprbnRegistry from "./chprbn-institutions.json";

export type InstitutionCategory =
  | "University"
  | "College of health technology"
  | "College of nursing"
  | "School of nursing"
  | "Polytechnic"
  | "Allied health institution"
  | "Other health-training institution";

export type InstitutionOwnership =
  | "Federal"
  | "State"
  | "Private"
  | "Faith-based"
  | "Public"
  | "Not specified";

export type InstitutionRecord = {
  name: string;
  state: string | null;
  category: InstitutionCategory;
  ownership: InstitutionOwnership;
  source: "CHPRBN" | "NBTE" | "NUC" | "NMCN" | "Legacy catalog";
  sourceStatus: string;
};

export const INSTITUTION_DATA_SOURCES = [
  {
    name: "Community Health Practitioners Registration Board of Nigeria",
    url: "https://app.chprbn.gov.ng/institutions",
    checkedOn: "2026-12-19",
    note:
      "Only entries marked Active or Expiring soon were imported. These are CHPRBN register statuses, not a claim that every programme at an institution is accredited.",
  },
  {
    name: "National Board for Technical Education public register",
    url: "https://digitalnbte.nbte.gov.ng/Public/Institutions",
    checkedOn: "2026-12-19",
    note:
      "Programme statuses are captured only for the institution records reviewed; verify current approval and each programme on the register.",
  },
  {
    name: "Nursing and Midwifery Council of Nigeria approved schools",
    url: "https://nmcn.gov.ng/apschool.html",
    checkedOn: "2026-12-19",
    note:
      "NMCN states its published approved-school list is subject to periodic review. This catalog does not assert current approval for individual NMCN entries.",
  },
  {
    name: "National Universities Commission",
    url: "https://www.nuc.edu.ng/",
    checkedOn: "2026-12-19",
    note:
      "University presence in the catalog is not evidence that a specific health programme is accredited.",
  },
] as const;

const categoryFor = (name: string): InstitutionCategory => {
  const normalized = name.toLocaleLowerCase();
  if (normalized.includes("university")) return "University";
  if (normalized.includes("polytechnic")) return "Polytechnic";
  if (normalized.includes("nursing")) {
    return normalized.includes("school of nursing")
      ? "School of nursing"
      : "College of nursing";
  }
  if (normalized.includes("college") && normalized.includes("health"))
    return "College of health technology";
  if (normalized.includes("school") && normalized.includes("health"))
    return "Other health-training institution";
  if (normalized.includes("health")) return "Allied health institution";
  return "Other health-training institution";
};

const ownershipFromChprbn = (ownership: string): InstitutionOwnership => {
  switch (ownership) {
    case "Private":
    case "Public":
    case "Faith-based":
      return ownership;
    default:
      return "Not specified";
  }
};

const chprbnRecords: InstitutionRecord[] = chprbnRegistry.map((record) => ({
  name: record.name,
  state: record.state || null,
  category: categoryFor(record.name),
  ownership: ownershipFromChprbn(record.ownership),
  source: "CHPRBN",
  sourceStatus: record.chprbnStatus,
}));

const nbteRecords: InstitutionRecord[] = [
  {
    name: "ABUTH School of Health Information Management",
    state: "Kaduna",
    category: "Other health-training institution",
    ownership: "Federal",
    source: "NBTE",
    sourceStatus: "1 active, 1 expiring soon, 1 expired programme",
  },
  {
    name: "Adamawa State College of Health Technology, Michika",
    state: "Adamawa",
    category: "College of health technology",
    ownership: "State",
    source: "NBTE",
    sourceStatus: "1 active, 4 expired programmes",
  },
  {
    name: "Adebayo Alao Akala College of Health Sciences, Ogbomosho",
    state: "Oyo",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Al-Haroon College of Health Sciences and Technology, Zaria",
    state: "Kaduna",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "5 active programmes",
  },
  {
    name: "Al-Ihsan College of Health Science and Technology",
    state: "Kebbi",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Al-Maarif College of Health Sciences and Technology, Potiskum",
    state: "Yobe",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "4 active, 1 expired programme",
  },
  {
    name: "Alheri College of Health Science and Technology, Salka",
    state: "Niger",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "3 active programmes",
  },
  {
    name: "Aminu Dabo College of Health Sciences and Technology, Kano",
    state: "Kano",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "12 active, 2 expired programmes",
  },
  {
    name: "Anambra State College of Health Technology, Obosi",
    state: "Anambra",
    category: "College of health technology",
    ownership: "State",
    source: "NBTE",
    sourceStatus: "6 active, 4 expired programmes",
  },
  {
    name: "Ar-Rahmaniyya College of Health Technology, Minna",
    state: "Niger",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Arewa Ambassador International College of Health Science and Technology, Zaria",
    state: "Kaduna",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Babalola Academy College of Health Technology, Oloru",
    state: "Kwara",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "4 active programmes",
  },
  {
    name: "Bayelsa State College of Health Technology, Otuogidi",
    state: "Bayelsa",
    category: "College of health technology",
    ownership: "State",
    source: "NBTE",
    sourceStatus: "6 active, 2 expired programmes",
  },
  {
    name: "AB Naibi College of Nursing Sciences, Lau",
    state: "Taraba",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Abdulrashid Dankoli College of Nursing Sciences, Kaduna",
    state: "Kaduna",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Abia State College of Nursing Sciences, Aba",
    state: "Abia",
    category: "College of nursing",
    ownership: "State",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Abobo Confluence College of Health Technology",
    state: "Kogi",
    category: "College of health technology",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active, 1 expired programme",
  },
  {
    name: "Adamu Fura College of Nursing Sciences, Gombe",
    state: "Gombe",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Adeshina College of Health Sciences and Technology, Share",
    state: "Kwara",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "3 active programmes",
  },
  {
    name: "Al-Ikhlas College of Health Sciences and Technology, Wudil",
    state: "Kano",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "4 active programmes",
  },
  {
    name: "Al-Kausar College of Health Technology Foundation, Kaduna",
    state: "Kaduna",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "3 active programmes",
  },
  {
    name: "Al-Maarif College of Nursing Sciences",
    state: "Yobe",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Ajorosun Ibadan College of Nursing",
    state: "Oyo",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Alive College of Nursing Sciences, Nnewi",
    state: "Anambra",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
  {
    name: "Almadina College of Nursing Sciences, Zaria",
    state: "Kaduna",
    category: "College of nursing",
    ownership: "Private",
    source: "NBTE",
    sourceStatus: "2 active programmes",
  },
];

const retainedCatalogNames = [
  "Abia State University",
  "Achievers University",
  "Adekunle Ajasin University",
  "Afe Babalola University",
  "Ahmadu Bello University",
  "Ambrose Alli University",
  "American University of Nigeria",
  "Augustine University",
  "Babcock University",
  "Bayero University Kano",
  "Bingham University",
  "Bowen University",
  "Chukwuemeka Odumegwu Ojukwu University",
  "Covenant University",
  "University of Cross River State",
  "Delta State University",
  "Dominican University",
  "Ebonyi State University",
  "Edwin Clark University",
  "Ekiti State University",
  "Elizade University",
  "Enugu State University of Science and Technology",
  "Federal University, Dutse",
  "Federal University, Dutsin-Ma",
  "Federal University, Gashua",
  "Federal University, Gusau",
  "Federal University, Kashere",
  "Federal University, Lafia",
  "Federal University, Lokoja",
  "Federal University, Otuoke",
  "Federal University, Oye-Ekiti",
  "Federal University, Wukari",
  "Federal University of Agriculture, Abeokuta",
  "Joseph Sarwuan Tarka University, Makurdi",
  "Federal University of Technology, Akure",
  "Federal University of Technology, Minna",
  "Federal University of Technology, Owerri",
  "Federal University of Health Sciences, Azare",
  "Federal University of Health Sciences, Ila-Orangun",
  "Federal University of Health Sciences, Otukpo",
  "Federal University of Petroleum Resources, Effurun",
  "Gombe State University",
  "Igbinedion University",
  "Ignatius Ajuru University of Education",
  "Imo State University",
  "Kaduna State University",
  "Aliko Dangote University of Science and Technology, Wudil",
  "Kebbi State University of Science and Technology",
  "Prince Abubakar Audu University, Anyigba",
  "Kwara State University",
  "Ladoke Akintola University of Technology",
  "Lagos State University",
  "Lead City University",
  "Madonna University",
  "Michael Okpara University of Agriculture",
  "Nasarawa State University",
  "National Open University of Nigeria",
  "Niger Delta University",
  "Nigerian Defence Academy",
  "Nnamdi Azikiwe University",
  "Nile University of Nigeria",
  "Obafemi Awolowo University",
  "Olabisi Onabanjo University",
  "Olusegun Agagu University of Science and Technology, Okitipupa",
  "Osun State University",
  "Plateau State University",
  "Redeemer's University",
  "Rivers State University",
  "Salem University",
  "Sokoto State University",
  "Tai Solarin University of Education",
  "Taraba State University",
  "University of Abuja",
  "University of Africa, Toru-Orua",
  "University of Benin",
  "University of Calabar",
  "University of Ibadan",
  "University of Ilorin",
  "University of Jos",
  "University of Lagos",
  "University of Maiduguri",
  "University of Medical Sciences, Ondo",
  "University of Nigeria",
  "University of Port Harcourt",
  "University of Uyo",
  "Usmanu Danfodiyo University",
  "Veritas University",
  "Yobe State University",
  "Abia State College of Health Sciences and Management Technology",
  "Adamawa State School of Nursing",
  "College of Nursing Sciences, Iyi-Enu",
  "Cross River State College of Health Technology",
  "Federal College of Dental Technology and Therapy",
  "Federal School of Medical Laboratory Science, Jos",
  "Lagos State College of Nursing",
  "National Orthopaedic Hospital Igbobi School of Nursing",
  "Oyo State College of Health Science and Technology",
  "Plateau State College of Health Technology",
  "School of Nursing, Lagos University Teaching Hospital",
  "School of Nursing, University College Hospital, Ibadan",
  "Yaba College of Technology",
];

const retainedCatalogLocations: Record<
  string,
  { state: string; ownership: InstitutionOwnership }
> = {
  "Abia State University": { state: "Abia", ownership: "State" },
  "Achievers University": { state: "Ondo", ownership: "Private" },
  "Adekunle Ajasin University": { state: "Ondo", ownership: "State" },
  "Afe Babalola University": { state: "Ekiti", ownership: "Private" },
  "Ahmadu Bello University": { state: "Kaduna", ownership: "Federal" },
  "Ambrose Alli University": { state: "Edo", ownership: "State" },
  "American University of Nigeria": { state: "Adamawa", ownership: "Private" },
  "Augustine University": { state: "Lagos", ownership: "Private" },
  "Babcock University": { state: "Ogun", ownership: "Private" },
  "Bayero University Kano": { state: "Kano", ownership: "Federal" },
  "Bingham University": { state: "Nasarawa", ownership: "Private" },
  "Bowen University": { state: "Osun", ownership: "Private" },
  "Chukwuemeka Odumegwu Ojukwu University": {
    state: "Anambra",
    ownership: "State",
  },
  "Covenant University": { state: "Ogun", ownership: "Private" },
  "University of Cross River State": {
    state: "Cross River",
    ownership: "State",
  },
  "Delta State University": { state: "Delta", ownership: "State" },
  "Dominican University": { state: "Oyo", ownership: "Private" },
  "Ebonyi State University": { state: "Ebonyi", ownership: "State" },
  "Edwin Clark University": { state: "Delta", ownership: "Private" },
  "Ekiti State University": { state: "Ekiti", ownership: "State" },
  "Elizade University": { state: "Ondo", ownership: "Private" },
  "Enugu State University of Science and Technology": {
    state: "Enugu",
    ownership: "State",
  },
  "Federal University, Dutse": { state: "Jigawa", ownership: "Federal" },
  "Federal University, Dutsin-Ma": { state: "Katsina", ownership: "Federal" },
  "Federal University, Gashua": { state: "Yobe", ownership: "Federal" },
  "Federal University, Gusau": { state: "Zamfara", ownership: "Federal" },
  "Federal University, Kashere": { state: "Gombe", ownership: "Federal" },
  "Federal University, Lafia": { state: "Nasarawa", ownership: "Federal" },
  "Federal University, Lokoja": { state: "Kogi", ownership: "Federal" },
  "Federal University, Otuoke": { state: "Bayelsa", ownership: "Federal" },
  "Federal University, Oye-Ekiti": { state: "Ekiti", ownership: "Federal" },
  "Federal University, Wukari": { state: "Taraba", ownership: "Federal" },
  "Federal University of Agriculture, Abeokuta": {
    state: "Ogun",
    ownership: "Federal",
  },
  "Joseph Sarwuan Tarka University, Makurdi": {
    state: "Benue",
    ownership: "Federal",
  },
  "Federal University of Technology, Akure": {
    state: "Ondo",
    ownership: "Federal",
  },
  "Federal University of Technology, Minna": {
    state: "Niger",
    ownership: "Federal",
  },
  "Federal University of Technology, Owerri": {
    state: "Imo",
    ownership: "Federal",
  },
  "Federal University of Health Sciences, Azare": {
    state: "Bauchi",
    ownership: "Federal",
  },
  "Federal University of Health Sciences, Ila-Orangun": {
    state: "Osun",
    ownership: "Federal",
  },
  "Federal University of Health Sciences, Otukpo": {
    state: "Benue",
    ownership: "Federal",
  },
  "Federal University of Petroleum Resources, Effurun": {
    state: "Delta",
    ownership: "Federal",
  },
  "Gombe State University": { state: "Gombe", ownership: "State" },
  "Igbinedion University": { state: "Edo", ownership: "Private" },
  "Ignatius Ajuru University of Education": {
    state: "Rivers",
    ownership: "State",
  },
  "Imo State University": { state: "Imo", ownership: "State" },
  "Kaduna State University": { state: "Kaduna", ownership: "State" },
  "Aliko Dangote University of Science and Technology, Wudil": {
    state: "Kano",
    ownership: "State",
  },
  "Kebbi State University of Science and Technology": {
    state: "Kebbi",
    ownership: "State",
  },
  "Prince Abubakar Audu University, Anyigba": {
    state: "Kogi",
    ownership: "State",
  },
  "Kwara State University": { state: "Kwara", ownership: "State" },
  "Ladoke Akintola University of Technology": {
    state: "Oyo",
    ownership: "State",
  },
  "Lagos State University": { state: "Lagos", ownership: "State" },
  "Lead City University": { state: "Oyo", ownership: "Private" },
  "Madonna University": { state: "Anambra", ownership: "Private" },
  "Michael Okpara University of Agriculture": {
    state: "Abia",
    ownership: "Federal",
  },
  "Nasarawa State University": { state: "Nasarawa", ownership: "State" },
  "National Open University of Nigeria": { state: "FCT", ownership: "Federal" },
  "Niger Delta University": { state: "Bayelsa", ownership: "State" },
  "Nigerian Defence Academy": { state: "Kaduna", ownership: "Federal" },
  "Nnamdi Azikiwe University": { state: "Anambra", ownership: "Federal" },
  "Nile University of Nigeria": { state: "FCT", ownership: "Private" },
  "Obafemi Awolowo University": { state: "Osun", ownership: "Federal" },
  "Olabisi Onabanjo University": { state: "Ogun", ownership: "State" },
  "Olusegun Agagu University of Science and Technology, Okitipupa": {
    state: "Ondo",
    ownership: "State",
  },
  "Osun State University": { state: "Osun", ownership: "State" },
  "Plateau State University": { state: "Plateau", ownership: "State" },
  "Redeemer's University": { state: "Osun", ownership: "Private" },
  "Rivers State University": { state: "Rivers", ownership: "State" },
  "Salem University": { state: "Kogi", ownership: "Private" },
  "Sokoto State University": { state: "Sokoto", ownership: "State" },
  "Tai Solarin University of Education": {
    state: "Ogun",
    ownership: "State",
  },
  "Taraba State University": { state: "Taraba", ownership: "State" },
  "University of Abuja": { state: "FCT", ownership: "Federal" },
  "University of Africa, Toru-Orua": { state: "Bayelsa", ownership: "State" },
  "University of Benin": { state: "Edo", ownership: "Federal" },
  "University of Calabar": { state: "Cross River", ownership: "Federal" },
  "University of Ibadan": { state: "Oyo", ownership: "Federal" },
  "University of Ilorin": { state: "Kwara", ownership: "Federal" },
  "University of Jos": { state: "Plateau", ownership: "Federal" },
  "University of Lagos": { state: "Lagos", ownership: "Federal" },
  "University of Maiduguri": { state: "Borno", ownership: "Federal" },
  "University of Medical Sciences, Ondo": {
    state: "Ondo",
    ownership: "State",
  },
  "University of Nigeria": { state: "Enugu", ownership: "Federal" },
  "University of Port Harcourt": { state: "Rivers", ownership: "Federal" },
  "University of Uyo": { state: "Akwa Ibom", ownership: "Federal" },
  "Usmanu Danfodiyo University": { state: "Sokoto", ownership: "Federal" },
  "Veritas University": { state: "FCT", ownership: "Private" },
  "Yobe State University": { state: "Yobe", ownership: "State" },
  "Abia State College of Health Sciences and Management Technology": {
    state: "Abia",
    ownership: "State",
  },
  "Adamawa State School of Nursing": { state: "Adamawa", ownership: "State" },
  "College of Nursing Sciences, Iyi-Enu": {
    state: "Anambra",
    ownership: "Faith-based",
  },
  "Cross River State College of Health Technology": {
    state: "Cross River",
    ownership: "State",
  },
  "Federal College of Dental Technology and Therapy": {
    state: "Enugu",
    ownership: "Federal",
  },
  "Federal School of Medical Laboratory Science, Jos": {
    state: "Plateau",
    ownership: "Federal",
  },
  "Lagos State College of Nursing": { state: "Lagos", ownership: "State" },
  "National Orthopaedic Hospital Igbobi School of Nursing": {
    state: "Lagos",
    ownership: "Federal",
  },
  "Oyo State College of Health Science and Technology": {
    state: "Oyo",
    ownership: "State",
  },
  "Plateau State College of Health Technology": {
    state: "Plateau",
    ownership: "State",
  },
  "School of Nursing, Lagos University Teaching Hospital": {
    state: "Lagos",
    ownership: "Federal",
  },
  "School of Nursing, University College Hospital, Ibadan": {
    state: "Oyo",
    ownership: "Federal",
  },
  "Yaba College of Technology": { state: "Lagos", ownership: "Federal" },
};

export const HEALTH_INSTITUTION_RECORDS: InstitutionRecord[] = [
  ...chprbnRecords,
  ...nbteRecords,
  ...retainedCatalogNames.map((name): InstitutionRecord => ({
    name,
    state: retainedCatalogLocations[name]?.state ?? null,
    category: categoryFor(name),
    ownership: retainedCatalogLocations[name]?.ownership ?? "Not specified",
    source: "Legacy catalog",
    sourceStatus:
      "Retained from the prior app catalog; verify current institution and programme status with the regulator.",
  })),
];

const uniqueInstitutionRecords = new Map<string, InstitutionRecord>();
for (const record of HEALTH_INSTITUTION_RECORDS) {
  const normalizedName = record.name.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
  const existing = uniqueInstitutionRecords.get(normalizedName);
  if (!existing || record.source === "CHPRBN" || record.source === "NBTE") {
    uniqueInstitutionRecords.set(normalizedName, record);
  }
}

export const NIGERIAN_HEALTH_INSTITUTIONS = Array.from(
  uniqueInstitutionRecords.values(),
  (record) => record.name,
).sort((a, b) => a.localeCompare(b));
