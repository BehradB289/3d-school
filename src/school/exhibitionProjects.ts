import rawProjects from './exhibitionProjectsData.json';
import type {
  AABBCollider,
  ExhibitionArchwayConfig,
  ExhibitionBoothPlacement,
  ExhibitionProject,
  SchoolDivision,
} from './types';

export const VETREN_2D_URL = 'https://behradb289.github.io/vetren/';
export const VETREN_3D_WORLD_URL = 'https://behradb289.github.io/3d-v';

export interface SchoolDivisionMeta {
  id: SchoolDivision;
  label: string;
  shortLabel: string;
  campus: 'boys' | 'girls';
  skirtHex: string;
  trimHex: string;
  bannerBgHex: string;
  accentHex: string;
  badgeClass: string;
}

export const SCHOOL_DIVISION_META: Record<SchoolDivision, SchoolDivisionMeta> = {
  'boys-secondary': {
    id: 'boys-secondary',
    label: 'دبیرستان پسرانه علوم پزشکی شیراز',
    shortLabel: 'دبیرستان پسرانه',
    campus: 'boys',
    skirtHex: '#1d4ed8',
    trimHex: '#38bdf8',
    bannerBgHex: '#0f2757',
    accentHex: '#38bdf8',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  },
  'boys-kids': {
    id: 'boys-kids',
    label: 'دبستان و کودکستان پسرانه علوم پزشکی',
    shortLabel: 'دبستان و کودکستان پسرانه',
    campus: 'boys',
    skirtHex: '#047857',
    trimHex: '#34d399',
    bannerBgHex: '#064e3b',
    accentHex: '#34d399',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  },
  'girls-secondary': {
    id: 'girls-secondary',
    label: 'دبیرستان دخترانه علوم پزشکی شیراز',
    shortLabel: 'دبیرستان دخترانه',
    campus: 'girls',
    skirtHex: '#6d28d9',
    trimHex: '#c084fc',
    bannerBgHex: '#3b0764',
    accentHex: '#c084fc',
    badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
  },
  'girls-kids': {
    id: 'girls-kids',
    label: 'کودکستان و دبستان دخترانه علوم پزشکی',
    shortLabel: 'کودکستان و دبستان دخترانه',
    campus: 'girls',
    skirtHex: '#be185d',
    trimHex: '#fb7185',
    bannerBgHex: '#500724',
    accentHex: '#fb7185',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
  },
};

export const EXHIBITION_PROJECTS: ExhibitionProject[] = rawProjects as ExhibitionProject[];

export const BOOTH_WIDTH = 1.28; // along aisle (Z)
export const BOOTH_DEPTH = 0.76; // across table (X)
export const BOOTH_SPACING = 1.6; // center-to-center Z step (0.32m clean gap between tables)

interface RowSpec {
  rowId: string;
  axis?: 'z' | 'x';
  x: number;
  z: number;
  spacing?: number;
  facing: number;
  count: number;
}

function layoutDivisionRows(
  projects: ExhibitionProject[],
  rows: RowSpec[],
  startIndex: number
): { booths: ExhibitionBoothPlacement[]; colliders: AABBCollider[] } {
  const booths: ExhibitionBoothPlacement[] = [];
  const colliders: AABBCollider[] = [];
  let cursor = 0;

  for (const row of rows) {
    const slice = projects.slice(cursor, cursor + row.count);
    cursor += slice.length;
    if (slice.length === 0) continue;

    const axis = row.axis ?? 'z';
    const step = row.spacing ?? BOOTH_SPACING;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;

    // Half-extents along world X and Z depend on whether booth is oriented along Z or X
    const halfX = axis === 'z' ? BOOTH_DEPTH / 2 : BOOTH_WIDTH / 2;
    const halfZ = axis === 'z' ? BOOTH_WIDTH / 2 : BOOTH_DEPTH / 2;

    for (let i = 0; i < slice.length; i++) {
      const bx = Number((axis === 'x' ? row.x + i * step : row.x).toFixed(3));
      const bz = Number((axis === 'z' ? row.z + i * step : row.z).toFixed(3));
      booths.push({
        index: startIndex + booths.length,
        project: slice[i],
        x: bx,
        z: bz,
        facing: row.facing,
        rowId: row.rowId,
      });
      minX = Math.min(minX, bx - halfX);
      maxX = Math.max(maxX, bx + halfX);
      minZ = Math.min(minZ, bz - halfZ);
      maxZ = Math.max(maxZ, bz + halfZ);
    }

    colliders.push({
      id: `expo_row_${row.rowId}`,
      minX: Number((minX - 0.04).toFixed(3)),
      maxX: Number((maxX + 0.04).toFixed(3)),
      minZ: Number((minZ - 0.04).toFixed(3)),
      maxZ: Number((maxZ + 0.04).toFixed(3)),
    });
  }

  return { booths, colliders };
}

function buildExhibitionLayout(): {
  booths: ExhibitionBoothPlacement[];
  colliders: AABBCollider[];
} {
  const boysSec = EXHIBITION_PROJECTS.filter((p) => p.schoolDivision === 'boys-secondary');
  const boysKids = EXHIBITION_PROJECTS.filter((p) => p.schoolDivision === 'boys-kids');
  const girlsSec = EXHIBITION_PROJECTS.filter((p) => p.schoolDivision === 'girls-secondary');
  const girlsKids = EXHIBITION_PROJECTS.filter((p) => p.schoolDivision === 'girls-kids');

  const booths: ExhibitionBoothPlacement[] = [];
  const colliders: AABBCollider[] = [];

  // 1. Boys' Secondary Innovation Plaza (13 projects) — Grand Open U-Shaped Gallery!
  //    5 West booths + 5 East booths + 3 Horizontal North Flagship Headliner booths facing visitors!
  const r1 = layoutDivisionRows(
    boysSec,
    [
      { rowId: 'boys_sec_west', axis: 'z', x: -9.6, z: -8.6, spacing: 1.9, facing: Math.PI / 2, count: 5 },
      { rowId: 'boys_sec_east', axis: 'z', x: 3.6, z: -8.6, spacing: 1.9, facing: -Math.PI / 2, count: 5 },
      { rowId: 'boys_sec_north', axis: 'x', x: -5.2, z: -10.6, spacing: 2.2, facing: 0, count: 3 },
    ],
    booths.length
  );
  booths.push(...r1.booths);
  colliders.push(...r1.colliders);

  // 2. Boys' Elementary & Kindergarten Expo (16 projects) — Twin-Wing Courtyard + Center Showcase Island!
  //    Creates two sweeping 4.6m-wide sunlit walkways around a sleek back-to-back center island (zero volleyball net!)
  const r2 = layoutDivisionRows(
    boysKids,
    [
      { rowId: 'boys_kids_west', axis: 'z', x: -9.6, z: 4.4, spacing: 1.85, facing: Math.PI / 2, count: 5 },
      { rowId: 'boys_kids_east', axis: 'z', x: 3.6, z: 4.4, spacing: 1.85, facing: -Math.PI / 2, count: 5 },
      { rowId: 'boys_kids_island_w', axis: 'z', x: -3.75, z: 5.5, spacing: 2.0, facing: -Math.PI / 2, count: 3 },
      { rowId: 'boys_kids_island_e', axis: 'z', x: -2.25, z: 5.5, spacing: 2.0, facing: Math.PI / 2, count: 3 },
    ],
    booths.length
  );
  booths.push(...r2.booths);
  colliders.push(...r2.colliders);

  // 3. Girls' Secondary Pavilion (11 projects) — Relocated cleanly to the Girls' First-Cycle High School Courtyard!
  //    5 booths along North Green Plaza (split cleanly around the Grand Main Entrance axis X=-76.3)
  //    + 6 booths along the wide South Concrete Promenade (keeping Blue Basketball & Volleyball Courts 100% open!)
  const r3 = layoutDivisionRows(
    girlsSec,
    [
      { rowId: 'girls_sec_north_w', axis: 'x', x: -86.2, z: -11.4, spacing: 2.2, facing: 0, count: 3 },
      { rowId: 'girls_sec_north_e', axis: 'x', x: -72.8, z: -11.4, spacing: 2.2, facing: 0, count: 2 },
      { rowId: 'girls_sec_south', axis: 'x', x: -85.4, z: 13.6, spacing: 2.7, facing: Math.PI, count: 6 },
    ],
    booths.length
  );
  booths.push(...r3.booths);
  colliders.push(...r3.colliders);

  // 4. Girls' Kindergarten & Elementary Pavilion (10 projects) — Center Promenade of Girls' Elementary Courtyard
  const r4 = layoutDivisionRows(
    girlsKids,
    [
      { rowId: 'girls_kids_west', axis: 'z', x: -50.6, z: -0.5, facing: Math.PI / 2, count: 5 },
      { rowId: 'girls_kids_east', axis: 'z', x: -34.2, z: -0.5, facing: -Math.PI / 2, count: 5 },
    ],
    booths.length
  );
  booths.push(...r4.booths);
  colliders.push(...r4.colliders);

  // Add solid post colliders for the 4 overhead exhibition archways (walkable cleanly underneath!)
  for (const arch of EXHIBITION_ARCHWAYS) {
    colliders.push(
      {
        id: `expo_arch_${arch.id}_l`,
        minX: Number((arch.xLeft - 0.24).toFixed(3)),
        maxX: Number((arch.xLeft + 0.24).toFixed(3)),
        minZ: Number((arch.z - 0.24).toFixed(3)),
        maxZ: Number((arch.z + 0.24).toFixed(3)),
      },
      {
        id: `expo_arch_${arch.id}_r`,
        minX: Number((arch.xRight - 0.24).toFixed(3)),
        maxX: Number((arch.xRight + 0.24).toFixed(3)),
        minZ: Number((arch.z - 0.24).toFixed(3)),
        maxZ: Number((arch.z + 0.24).toFixed(3)),
      }
    );
  }

  return { booths, colliders };
}

export const EXHIBITION_ARCHWAYS: ExhibitionArchwayConfig[] = [
  {
    id: 'boys_sec',
    division: 'boys-secondary',
    title: 'نمایشگاه پروژه‌های دبیرستان پسرانه',
    subtitle: 'علوم پزشکی شیراز — هوش مصنوعی، کدنویسی و پژوهش',
    xLeft: -9.6,
    xRight: 3.6,
    z: 1.4,
    primaryHex: '#0f2757',
    accentHex: '#38bdf8',
  },
  {
    id: 'boys_kids',
    division: 'boys-kids',
    title: 'نمایشگاه دبستان و کودکستان پسرانه',
    subtitle: 'علوم پزشکی شیراز — آزمایش‌های علمی، نجوم و دست‌ساخته',
    xLeft: -9.6,
    xRight: 3.6,
    z: 14.3,
    primaryHex: '#064e3b',
    accentHex: '#34d399',
  },
  {
    id: 'girls_sec',
    division: 'girls-secondary',
    title: 'نمایشگاه پروژه‌های دبیرستان دخترانه',
    subtitle: 'دبیرستان دوره اول دخترانه — پژوهش، فناوری، نجوم و هنر',
    xLeft: -83.0,
    xRight: -72.0,
    z: 11.2,
    primaryHex: '#3b0764',
    accentHex: '#c084fc',
  },
  {
    id: 'girls_kids',
    division: 'girls-kids',
    title: 'نمایشگاه کودکستان و دبستان دخترانه',
    subtitle: 'علوم پزشکی شیراز — طبیعت، آزمایش و اختراعات بازیافتی',
    xLeft: -50.6,
    xRight: -34.2,
    z: 7.45,
    primaryHex: '#500724',
    accentHex: '#fb7185',
  },
];

const BUILT = buildExhibitionLayout();

export const EXHIBITION_BOOTHS: ExhibitionBoothPlacement[] = BUILT.booths;
export const BOYS_EXHIBITION_BOOTHS: ExhibitionBoothPlacement[] = BUILT.booths.filter((b) =>
  b.project.schoolDivision.startsWith('boys')
);
export const GIRLS_EXHIBITION_BOOTHS: ExhibitionBoothPlacement[] = BUILT.booths.filter(
  (b) => b.project.schoolDivision === 'girls-kids'
);
export const GIRLS_HS_EXHIBITION_BOOTHS: ExhibitionBoothPlacement[] = BUILT.booths.filter(
  (b) => b.project.schoolDivision === 'girls-secondary'
);
export const EXHIBITION_ROW_COLLIDERS: AABBCollider[] = BUILT.colliders;

const PROJECT_MAP = new Map<string, ExhibitionProject>(
  EXHIBITION_PROJECTS.map((p) => [p.id, p])
);

export function getExhibitionProjectById(id: string): ExhibitionProject | undefined {
  return PROJECT_MAP.get(id);
}
