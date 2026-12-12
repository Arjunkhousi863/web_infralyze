import type {
  Circular,
  CodeStandard,
  LabNote,
  Notice,
  SorCategory,
  SorChapter,
  SorItem,
} from '@/types/content';

/** Local seed shape kept for the offline library store (quiz now uses the API). */
export type SeedQuizQuestion = {
  id: number;
  category: string;
  clause_ref: string;
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
  is_published: boolean;
  sort_order: number;
};

const RATE_NOTE = 'Sample figure for the screen layout. Use the notified SOR.';

export const sampleNotice =
  'Rates, circulars, and code notes in this build are sample records so the library has a usable shape. Confirm the notified MP PWD SOR and the official publication before you use a figure on site. Admin edits stay in this browser.';

type RoadItem = Omit<
  SorItem,
  'chapter_code' | 'chapter_title' | 'category_slug' | 'category_title' | 'rate_note'
>;

const road: SorCategory = {
  id: 1,
  slug: 'road-and-bridge',
  title: 'MPPWD SOR for Road & Bridge Works',
  summary: 'Road and bridge schedule, arranged from chapter down to item.',
  description:
    'Drill down from chapter to item. Each row carries scope, materials, a construction note, acceptance checks, and when the layer can take traffic. Figures below are samples for the MP PWD road and bridge SOR in force from 11 April 2025.',
  status: 'published',
  accent: 'road',
  sort_order: 1,
};

const building: SorCategory = {
  id: 2,
  slug: 'building-works',
  title: 'MPPWD SOR for Building Works',
  summary: 'Building works will use the same chapter-and-item layout.',
  description:
    'The building SOR is not open in this release. When it is published it will follow the same lookup as road and bridge works.',
  status: 'coming_soon',
  accent: 'building',
  sort_order: 2,
};

export const categories: SorCategory[] = [road, building];

export const chapters: SorChapter[] = [
  { id: 1, code: '400', title: 'Sub-bases and bases', sort_order: 1 },
  { id: 2, code: '500', title: 'Bituminous courses', sort_order: 2 },
  { id: 3, code: '800', title: 'Traffic signs and markings', sort_order: 3 },
];

function item(
  id: number,
  chapterId: number,
  code: string,
  description: string,
  unit: string,
  rate: string,
  scope: string,
  materials: string,
  method: string,
  acceptance: string,
  opening: string,
): RoadItem {
  return {
    id,
    chapter_id: chapterId,
    item_code: code,
    description,
    unit,
    rate,
    scope,
    materials,
    method,
    acceptance,
    opening_to_traffic: opening,
  };
}

export const roadItems: RoadItem[] = [
  item(
    1,
    1,
    '4.01',
    'Granular sub-base with close graded material',
    'cum',
    '1,840',
    'A drainage and levelling layer under the pavement, built from an approved grading.',
    'Crushed stone, gravel, or a blend that meets the approved grading band.',
    'Mix to a uniform moisture, spread in layers, and compact to the required density.',
    'Check grading, moisture, compacted thickness, surface profile, and field density against the laboratory maximum dry density.',
    'Do not open the layer to construction traffic until density and profile are accepted.',
  ),
  item(
    2,
    1,
    '4.06',
    'Wet mix macadam base',
    'cum',
    '2,460',
    'A plant-mixed crushed aggregate base laid wet and compacted as a structural layer.',
    'Crushed aggregate and water batched to the approved grading and moisture.',
    'Mix in a plant, transport without segregating, lay, and roll to the specified density.',
    'Grading of the mix, moisture at laying, compacted density, thickness, and surface regularity.',
    'Keep construction traffic off until the layer has been accepted.',
  ),
  item(
    3,
    1,
    '4.07',
    'Crusher-run macadam base',
    'cum',
    '2,280',
    'Furnish, place, and compact crushed stone aggregate as a base. This is not a cement-bound or bituminous layer.',
    'Crusher-run aggregate of the specified size and grading.',
    'Spread in layers, add water as required, and roll until the specified density is reached.',
    'Grading, compacted thickness, and field density.',
    'Open only after compaction is accepted.',
  ),
  item(
    4,
    2,
    '5.01',
    'Prime coat on a granular surface',
    'sqm',
    '42',
    'Low-viscosity bituminous prime on a non-bituminous base before the first bituminous course.',
    'Approved prime at the designed rate.',
    'Clean the surface, spray uniformly, and allow the prime to cure.',
    'Rate of application, uniformity, and a cured surface without pools.',
    'Keep traffic off until the prime has cured.',
  ),
  item(
    5,
    2,
    '5.02',
    'Tack coat on an existing bituminous surface',
    'sqm',
    '18',
    'A light bituminous film that bonds the next layer to an existing bituminous or primed surface.',
    'Approved emulsion or bitumen at the tack rate.',
    'Clean the surface, spray a thin uniform film, and let it break before the paver arrives.',
    'Coverage without puddles.',
    'Pave while the tack is still effective.',
  ),
  item(
    6,
    2,
    '5.06',
    'Dense bituminous macadam',
    'cum',
    '8,950',
    'A dense-graded bituminous base or binder course mixed to an approved job-mix formula.',
    'Aggregates and binder at the job-mix grading and binder content.',
    'Produce in a hot-mix plant, lay with a paver, and compact before the mat cools out of range.',
    'Job-mix grading and binder content, temperatures, density, thickness, and profile.',
    'Open to traffic only after the mat has cooled and been accepted.',
  ),
  item(
    7,
    2,
    '5.08',
    'Bituminous concrete wearing course',
    'cum',
    '9,720',
    'The dense wearing course mixed, laid, and compacted to the approved job-mix formula.',
    'Coarse and fine aggregate, filler, and binder as fixed by the job-mix formula.',
    'Control plant temperature, lay to the design thickness, and complete rolling in sequence.',
    'Binder content, grading, density, thickness, surface regularity, and finish.',
    'Open when the layer has cooled and thickness and finish are accepted.',
  ),
  item(
    8,
    3,
    '8.03',
    'Thermoplastic road marking',
    'sqm',
    '780',
    'Retroreflective thermoplastic markings laid to the signage drawings.',
    'Thermoplastic compound and glass beads of the specified class.',
    'Clean and dry the pavement, apply at the specified thickness, and drop beads.',
    'Thickness, width, colour, bead retention, and alignment.',
    'Keep traffic off the line until it has set.',
  ),
];

export function toSorItem(row: RoadItem): SorItem {
  const chapter = chapters.find((entry) => entry.id === row.chapter_id);
  return {
    ...row,
    rate_note: RATE_NOTE,
    chapter_code: chapter?.code ?? '',
    chapter_title: chapter?.title ?? '',
    category_slug: road.slug,
    category_title: road.title,
  };
}

export const seedCirculars: Circular[] = [
  {
    id: 1,
    title: 'Sample: adoption of the road and bridge SOR from 11 April 2025',
    summary:
      'Placeholder circular describing where the current road and bridge schedule sits in the library.',
    department: 'MP PWD (sample)',
    reference_no: 'SAMPLE/SOR/2025/01',
    published_on: '2025-04-11',
    body: 'This is a sample record so the circular feed has a shape. Replace it from the admin desk with the official order.\n\nThe official signed circular remains the document that governs the work.',
    is_published: true,
    created_at: '2025-04-11T00:00:00.000Z',
  },
  {
    id: 2,
    title: 'Sample: quality control checks before a bituminous layer is opened',
    summary: 'A reminder of the checks a section engineer records before traffic uses a new mat.',
    department: 'MP PWD QC (sample)',
    reference_no: 'SAMPLE/QC/2025/14',
    published_on: '2025-06-02',
    body: 'Sample note only.\n\nBefore a bituminous layer is opened, record density or voids as specified, compacted thickness, surface regularity, and that prime or tack was accepted underneath.',
    is_published: true,
    created_at: '2025-06-02T00:00:00.000Z',
  },
  {
    id: 3,
    title: 'Sample: frequency of field density tests on granular layers',
    summary: 'How to file test frequency so the ready reckoner and the lab register agree.',
    department: 'MP PWD QC (sample)',
    reference_no: 'SAMPLE/QC/2025/22',
    published_on: '2025-08-19',
    body: 'Sample note only.\n\nTie each field-density result to the chainage, layer, and SOR item. The contract specification fixes the real frequency and the pass value.',
    is_published: true,
    created_at: '2025-08-19T00:00:00.000Z',
  },
  {
    id: 4,
    title: 'Sample: building works schedule not yet loaded',
    summary: 'Explains the coming-soon state of the building SOR inside the product.',
    department: 'Infralyze (sample)',
    reference_no: 'SAMPLE/APP/2025/03',
    published_on: '2025-09-01',
    body: 'The building works SOR card stays visible so engineers can see it is planned. It does not contain rates.',
    is_published: true,
    created_at: '2025-09-01T00:00:00.000Z',
  },
];

export const codes: CodeStandard[] = [
  {
    id: 1,
    slug: 'morth-road-bridge-5th',
    family: 'MoRTH',
    code: 'MoRTH 5th Revision',
    title: 'Specifications for Road and Bridge Works',
    summary:
      'How the clause structure is used on a highway QC desk. This is a guide to the book, not the book.',
    key_points: [
      'Read the clause for the layer you are paying, then the cross-referenced material and test clauses.',
      'Acceptance is the set of limits in the clause, not a site habit.',
      'A job-mix formula, once approved, is the mix you produce.',
      'Infralyze summaries help you find the clause. The published specification governs.',
    ],
    body: 'The quiz and the SOR notes point at clause numbers such as 407 so you can open the official MoRTH specification at the right page. They do not replace it.',
  },
  {
    id: 2,
    slug: 'irc-37',
    family: 'IRC',
    code: 'IRC:37',
    title: 'Design of flexible pavements',
    summary:
      'A pointer to the pavement design code used to choose layer thicknesses and materials.',
    key_points: [
      'Design traffic, subgrade CBR, and reliability drive the thickness combination.',
      'A site change in subgrade strength is a design issue, not only a compaction issue.',
      'Use the current edition named in the contract.',
    ],
    body: 'Keep the edition and the designer’s pavement catalogue with the agreement. This card is only a wayfinding note.',
  },
  {
    id: 3,
    slug: 'is-2386',
    family: 'IS',
    code: 'IS 2386',
    title: 'Tests for aggregates',
    summary:
      'The usual Indian standard family for aggregate shape, strength, and durability tests.',
    key_points: [
      'Impact value speaks to toughness under a sudden load.',
      'Flakiness and elongation describe particle shape.',
      'Quote the part number of IS 2386 that the specification actually calls up.',
    ],
    body: 'Record the part, the sample size, and the source of the aggregate on the lab sheet.',
  },
  {
    id: 4,
    slug: 'is-2720',
    family: 'IS',
    code: 'IS 2720',
    title: 'Methods of test for soils',
    summary:
      'Soil classification, compaction, and CBR tests that sit under embankment and subgrade control.',
    key_points: [
      'Maximum dry density and optimum moisture come from the lab compaction test named in the contract.',
      'Field density is compared with that laboratory value.',
      'CBR samples have to match the condition the design assumed.',
    ],
    body: 'A density percentage without the reference MDD is not an acceptance result.',
  },
  {
    id: 5,
    slug: 'astm-d6927',
    family: 'ASTM',
    code: 'ASTM D6927',
    title: 'Marshall stability and flow',
    summary: 'A referenced laboratory method for stability and flow of bituminous specimens.',
    key_points: [
      'Use it only when the contract names Marshall.',
      'Stability and flow are a pair.',
      'Specimen height correction and temperature must follow the method.',
    ],
    body: 'This card names the method. It is not the text of ASTM D6927.',
  },
  {
    id: 6,
    slug: 'bs-812-shape',
    family: 'BS',
    code: 'BS 812',
    title: 'Aggregate shape tests',
    summary: 'British standard methods sometimes cited for flakiness and elongation.',
    key_points: [
      'Confirm the contract really cites BS 812 and not the IS equivalent.',
      'Do not mix limits from one standard with the procedure of another.',
    ],
    body: 'If the specification cites an IS method, follow that method.',
  },
];

export const labs: LabNote[] = [
  {
    id: 1,
    slug: 'field-density',
    name: 'Field density of a compacted layer',
    material: 'Soil, GSB, WMM',
    summary:
      'Compare in-place dry density with the laboratory maximum dry density for the approved material.',
    frequency: 'As the contract states, and wherever the layer looks segregated or loose.',
    method: 'Sand replacement or core cutter, on the layer you are accepting.',
    acceptance:
      'Field dry density at or above the percentage of laboratory MDD named in the clause.',
    equipment: 'Sand-replacement cone and calibrated sand, or core cutter, balance, and oven.',
  },
  {
    id: 2,
    slug: 'aggregate-impact',
    name: 'Aggregate impact value',
    material: 'Coarse aggregate',
    summary: 'A toughness check: how much the aggregate crushes under a standard falling hammer.',
    frequency: 'On each new source, and again when the quarry face or the crusher setting changes.',
    method: 'Follow the part of IS 2386 named in the specification.',
    acceptance: 'Impact value not above the maximum the clause allows for that layer.',
    equipment: 'Impact machine, measure, tamping rod, and the sieves named in the method.',
  },
  {
    id: 3,
    slug: 'bitumen-extraction',
    name: 'Binder content by extraction',
    material: 'Bituminous mix',
    summary: 'Checks that the plant is producing the binder content fixed by the job-mix formula.',
    frequency: 'As stated for the lot, and whenever the mix looks dry or rich.',
    method: 'Centrifuge or the other extraction method the specification names.',
    acceptance: 'Binder content within the tolerance of the approved job-mix formula.',
    equipment: 'Extraction apparatus, solvent allowed by the method, balance, and sieves.',
  },
  {
    id: 4,
    slug: 'cbr',
    name: 'California bearing ratio',
    material: 'Subgrade soil',
    summary:
      'A strength index used to confirm that the prepared subgrade still matches the pavement design.',
    frequency: 'On the prepared formation at the interval the specification states.',
    method:
      'Follow the cited part of IS 2720. Match soaking to the condition the designer assumed.',
    acceptance: 'CBR not below the value the design and the specification require.',
    equipment: 'CBR mould, surcharge weights, loading frame, and a soaking tank when required.',
  },
  {
    id: 5,
    slug: 'flakiness-elongation',
    name: 'Flakiness and elongation',
    material: 'Coarse aggregate',
    summary:
      'Particle shape. Flaky and long particles make compaction and bitumen demand harder to control.',
    frequency: 'Each source approval, then as the quality plan states.',
    method: 'Gauge the size fraction named in the standard the contract cites.',
    acceptance: 'Indices within the limits of the layer clause.',
    equipment: 'Thickness gauge, length gauge, and the sieves that define the fraction.',
  },
];

export const seedQuestions: SeedQuizQuestion[] = [
  {
    id: 1,
    category: 'Bases',
    clause_ref: 'MoRTH Cl. 407.1',
    prompt:
      'According to MoRTH Specifications, Clause 407.1, what does the work of crusher-run macadam base consist of?',
    options: [
      'Laying granular soil without compaction',
      'Furnishing, placing and compacting crushed stone aggregate',
      'Mixing cement and aggregate and compacting it',
      'Laying and compacting bituminous aggregate',
    ],
    correct_index: 1,
    explanation:
      'Crusher-run macadam is crushed stone furnished, placed, and compacted. It is not a soil spread, a cement-bound layer, or a bituminous mix.',
    is_published: true,
    sort_order: 1,
  },
  {
    id: 2,
    category: 'Bituminous',
    clause_ref: 'Prime coat',
    prompt: 'What is the job of a prime coat?',
    options: [
      'Bond a new bituminous layer to an existing bituminous surface',
      'Plug surface voids and bind a non-bituminous base before the first bituminous course',
      'Seal a cracked concrete deck with epoxy',
      'Raise the plasticity index of embankment soil',
    ],
    correct_index: 1,
    explanation:
      'Prime goes on a non-bituminous surface. Tack is the bond coat on an existing bituminous surface.',
    is_published: true,
    sort_order: 2,
  },
  {
    id: 3,
    category: 'Bituminous',
    clause_ref: 'Tack coat',
    prompt: 'Where is a tack coat applied?',
    options: [
      'On a finished concrete kerb only',
      'On an existing bituminous or primed surface before the next bituminous layer',
      'On a wet subgrade in place of a filter layer',
      'On uncompacted crusher-run macadam used as a wearing course',
    ],
    correct_index: 1,
    explanation:
      'Tack is a thin bond film on a surface that will receive another bituminous layer.',
    is_published: true,
    sort_order: 3,
  },
  {
    id: 4,
    category: 'Bases',
    clause_ref: 'WMM',
    prompt: 'Wet mix macadam is produced by:',
    options: [
      'Mixing aggregate and water in a plant to a controlled grading and moisture, then laying and compacting',
      'Hand-mixing cement, sand, and bitumen on the formation',
      'Laying dry stone metal and opening it to traffic for compaction',
      'Spraying emulsion on a finished bituminous concrete layer',
    ],
    correct_index: 0,
    explanation: 'WMM is a plant-mixed, water-bound aggregate base.',
    is_published: true,
    sort_order: 4,
  },
  {
    id: 5,
    category: 'Field control',
    clause_ref: 'Density',
    prompt: 'Field density of a compacted granular layer is judged against:',
    options: [
      'The loose bulk density of the stockpile only',
      'The laboratory maximum dry density for the approved material',
      'The specific gravity of bitumen',
      'The daily mean air temperature',
    ],
    correct_index: 1,
    explanation:
      'The percentage that matters is field dry density over the laboratory MDD of that material.',
    is_published: true,
    sort_order: 5,
  },
  {
    id: 6,
    category: 'Aggregates',
    clause_ref: 'IS 2386',
    prompt: 'Aggregate impact value is used mainly to judge:',
    options: [
      'The toughness of coarse aggregate under a sudden load',
      'The flash point of bitumen',
      'The cement content of concrete',
      'The CBR of subgrade soil',
    ],
    correct_index: 0,
    explanation: 'Impact value is an aggregate toughness test.',
    is_published: true,
    sort_order: 6,
  },
  {
    id: 7,
    category: 'Bituminous',
    clause_ref: 'Opening to traffic',
    prompt: 'Before a bituminous wearing course is opened to traffic, the usual QC close-out is:',
    options: [
      'Only that the paver has left the site',
      'Compaction, finish, cooling where specified, and acceptance of thickness and profile',
      'An increase in the subgrade plasticity index',
      'Proof that the prime coat was omitted',
    ],
    correct_index: 1,
    explanation: 'Opening is an acceptance step, not just the paver leaving the site.',
    is_published: true,
    sort_order: 7,
  },
  {
    id: 8,
    category: 'Bituminous',
    clause_ref: 'Job-mix formula',
    prompt: 'An approved job-mix formula fixes:',
    options: [
      'The aggregate grading and binder content you are allowed to produce',
      'The name of the paving contractor',
      'The colour of the road marking',
      'The rainfall at the nearest town',
    ],
    correct_index: 0,
    explanation: 'The job-mix formula is the recipe. Production tests are compared with it.',
    is_published: true,
    sort_order: 8,
  },
  {
    id: 9,
    category: 'Field control',
    clause_ref: 'Compaction',
    prompt: 'A granular layer laid without the specified compaction should be:',
    options: [
      'Accepted under the crusher-run macadam clause because stone was used',
      'Rejected or reworked until the specified density is achieved',
      'Accepted if the surface looks even',
      'Treated as a substitute for prime coat',
    ],
    correct_index: 1,
    explanation: 'Looking even is not density.',
    is_published: true,
    sort_order: 9,
  },
  {
    id: 10,
    category: 'Practice',
    clause_ref: 'Using this library',
    prompt: 'Code summaries inside Infralyze are:',
    options: [
      'A substitute for the signed contract specification',
      'Field notes that help you find the requirement — the official publication still governs',
      'Optional comments with no link to acceptance',
      'Rate analyses from the building SOR',
    ],
    correct_index: 1,
    explanation:
      'The app is a wayfinding notebook. The notified SOR and the published standard remain the authority.',
    is_published: true,
    sort_order: 10,
  },
];

export const seedNotices: Notice[] = [
  {
    id: 1,
    title: 'Building works SOR',
    body: 'The building schedule is marked coming soon. Road and bridge items are the live library.',
    is_active: true,
    created_at: '2025-09-01T00:00:00.000Z',
  },
  {
    id: 2,
    title: 'Sample rates',
    body: 'Every rate on an SOR row is a sample so the screen has a number. Use the notified schedule on site.',
    is_active: true,
    created_at: '2025-09-02T00:00:00.000Z',
  },
];
