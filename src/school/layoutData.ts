import { EXHIBITION_ROW_COLLIDERS } from './exhibitionProjects';
import type { AABBCollider, StructuralBox, ViewpointConfig, WalkableZone } from './types';

/**
 * Master non-overlapping campus coordinate system (units: meters, Y=0 is courtyard green turf).
 * North = -Z, South = +Z, East = +X, West = -X.
 *
 * Every primary building, wall, kiosk, and veranda meets neighbors at exact butt-joint
 * coordinates (zero interpenetration, zero Z-fighting, nothing clipping into walls).
 */
export const CAMPUS_BOUNDS = {
  minX: -100.8,
  maxX: 30.6,
  minZ: -44.2,
  maxZ: 25.1,
} as const;

export const PLAYER_RADIUS = 0.42;
export const PLAYER_EYE_HEIGHT = 1.52;
export const MAX_STEP_UP = 0.42;

/**
 * Exact architectural footprints used both by 3D builders and by the unit-test overlap auditor.
 */
export const STRUCTURAL_BOXES: StructuralBox[] = [
  // North Main Junior High Building split cleanly around the walkable Entrance Portal & Main Lobby (X: -5.8..+2.8)
  { id: 'main_building_west', minX: -10.5, maxX: -5.8, minY: 0, maxY: 9.2, minZ: -28.2, maxZ: -20.6, category: 'building' },
  { id: 'main_building_east', minX: 2.8, maxX: 20.5, minY: 0, maxY: 9.2, minZ: -28.2, maxZ: -20.6, category: 'building' },
  { id: 'main_portal_base', minX: -5.8, maxX: 2.8, minY: 0, maxY: 1.4, minZ: -20.95, maxZ: -20.6, category: 'building' },
  { id: 'main_portal_pier_w', minX: -5.8, maxX: -3.55, minY: 1.4, maxY: 4.55, minZ: -20.95, maxZ: -20.6, category: 'building' },
  { id: 'main_portal_pier_e', minX: 0.55, maxX: 2.8, minY: 1.4, maxY: 4.55, minZ: -20.95, maxZ: -20.6, category: 'building' },
  { id: 'main_portal_lintel', minX: -5.8, maxX: 2.8, minY: 4.55, maxY: 5.05, minZ: -20.95, maxZ: -20.6, category: 'building' },
  { id: 'main_portal_upper', minX: -5.8, maxX: 2.8, minY: 5.05, maxY: 9.2, minZ: -28.2, maxZ: -20.6, category: 'building' },
  { id: 'main_north_hall', minX: -6.2, maxX: 3.2, minY: 0, maxY: 9.2, minZ: -43.0, maxZ: -28.2, category: 'building' },
  { id: 'main_east_corridor_wing', minX: 3.2, maxX: 10.4, minY: 0, maxY: 5.2, minZ: -30.7, maxZ: -28.2, category: 'building' },
  // Expanded Grand Avicenna Hall Auditorium (27.0m long x 10.0m wide x 9.6m tall — zero overlap!)
  { id: 'avicenna_hall', minX: 3.2, maxX: 30.2, minY: 0, maxY: 9.6, minZ: -40.7, maxZ: -30.7, category: 'building' },
  { id: 'main_west_corridor_wing', minX: -10.5, maxX: -6.2, minY: 0, maxY: 5.2, minZ: -37.0, maxZ: -33.0, category: 'building' },

  { id: 'nw_wing', minX: -27.4, maxX: -10.5, minY: 0, maxY: 8.2, minZ: -33.5, maxZ: -27.1, category: 'building' },
  { id: 'hs_building', minX: 20.6, maxX: 31.1, minY: 0, maxY: 9.4, minZ: -26.4, maxZ: -18.8, category: 'building' },

  // South-East Study & Technology Building (flush against East Wall at X=31.1 and South Wall at Z=25.6)
  { id: 'se_study_ground', minX: 25.9, maxX: 31.1, minY: 0, maxY: 3.2, minZ: 17.6, maxZ: 25.6, category: 'building' },
  { id: 'se_study_upper', minX: 25.3, maxX: 31.1, minY: 3.2, maxY: 7.3, minZ: 17.2, maxZ: 25.6, category: 'building' },

  // Shared Mosque (faces Boys' Yard on East and spacious 8.8m Girls' North facade + West!), Guardhouse, Gate, Utility, Restrooms
  { id: 'mosque_body', minX: -39.2, maxX: -25.4, minY: 0, maxY: 6.2, minZ: 11.2, maxZ: 21.2, category: 'building' },
  { id: 'mosque_nw_tower', minX: -39.2, maxX: -35.6, minY: 6.2, maxY: 8.4, minZ: 11.2, maxZ: 15.2, category: 'building' },
  { id: 'mosque_mural_wall', minX: -25.4, maxX: -23.6, minY: 0, maxY: 3.6, minZ: 11.2, maxZ: 15.6, category: 'wall' },
  { id: 'guardhouse', minX: -27.4, maxX: -23.8, minY: 0, maxY: 3.1, minZ: 21.2, maxZ: 24.2, category: 'building' },
  { id: 'front_gate', minX: -23.8, maxX: -20.2, minY: 0, maxY: 3.6, minZ: 23.7, maxZ: 24.3, category: 'wall' },
  { id: 'utility_room', minX: -20.2, maxX: -17.6, minY: 0, maxY: 3.1, minZ: 22.8, maxZ: 25.6, category: 'building' },
  { id: 'restroom_block', minX: -17.6, maxX: 2.0, minY: 0, maxY: 3.2, minZ: 23.3, maxZ: 25.6, category: 'building' },

  // South Perimeter Kiosks (flush in front of South Wall Z=25.6, clean gaps between each unit)
  { id: 'buffet_kiosk', minX: 3.4, maxX: 8.2, minY: 0, maxY: 2.85, minZ: 22.2, maxZ: 25.0, category: 'kiosk' },
  { id: 'blue_conex', minX: 9.8, maxX: 15.3, minY: 0, maxY: 2.75, minZ: 22.5, maxZ: 25.2, category: 'kiosk' },
  { id: 'rainbow_conex', minX: 15.6, maxX: 20.4, minY: 0, maxY: 2.62, minZ: 22.5, maxZ: 25.2, category: 'kiosk' },
  { id: 'se_side_door_wall', minX: 20.8, maxX: 22.6, minY: 0, maxY: 3.5, minZ: 24.2, maxZ: 24.8, category: 'wall' },

  // Dividing Wall & Open Walkable Connecting Passage ("چاپ و تکثیر" -> Girls' School Back Entrance!)
  { id: 'west_wall', minX: -27.4, maxX: -26.8, minY: 0, maxY: 3.4, minZ: -22.2, maxZ: 11.2, category: 'wall' },
  { id: 'back_pass_pier_s', minX: -27.4, maxX: -26.8, minY: 0, maxY: 3.6, minZ: -25.15, maxZ: -22.2, category: 'wall' },
  { id: 'back_pass_pier_n', minX: -27.4, maxX: -26.8, minY: 0, maxY: 3.6, minZ: -27.1, maxZ: -26.55, category: 'wall' },
  { id: 'east_wall_north', minX: 31.1, maxX: 31.7, minY: 0, maxY: 3.4, minZ: -18.8, maxZ: 17.6, category: 'wall' },
  { id: 'south_wall', minX: -23.8, maxX: 31.7, minY: 0, maxY: 3.2, minZ: 25.6, maxZ: 26.2, category: 'wall' },

  // Ivy Fence & Stone Drinking Fountain
  { id: 'ivy_north_fence', minX: -26.8, maxX: -16.2, minY: 0, maxY: 2.6, minZ: -22.4, maxZ: -22.0, category: 'wall' },
  { id: 'stone_fountain', minX: 29.8, maxX: 31.1, minY: 0, maxY: 2.0, minZ: 9.6, maxZ: 12.6, category: 'prop' },

  // Girls' Elementary School Campus (دبستان دخترانه علوم پزشکی شیراز — West of X = -27.4, 0.000m overlap!)
  { id: 'girls_main_building', minX: -65.0, maxX: -27.4, minY: 0, maxY: 8.6, minZ: -33.5, maxZ: -27.1, category: 'building' },
  { id: 'girls_rockery', minX: -30.8, maxX: -27.4, minY: 0, maxY: 4.2, minZ: -22.0, maxZ: -16.2, category: 'prop' },
  { id: 'girls_east_service_room', minX: -30.4, maxX: -27.4, minY: 0, maxY: 3.4, minZ: 6.6, maxZ: 11.2, category: 'building' },
  { id: 'girls_west_wall_south', minX: -65.0, maxX: -64.4, minY: 0, maxY: 3.4, minZ: -25.25, maxZ: 19.5, category: 'wall' },
  { id: 'girls_south_annex', minX: -65.0, maxX: -42.0, minY: 0, maxY: 7.2, minZ: 19.5, maxZ: 25.6, category: 'building' },
  { id: 'girls_south_gate', minX: -42.0, maxX: -39.2, minY: 0, maxY: 3.4, minZ: 21.2, maxZ: 21.8, category: 'wall' },
  { id: 'girls_south_perimeter', minX: -39.2, maxX: -27.4, minY: 0, maxY: 3.2, minZ: 25.6, maxZ: 26.2, category: 'wall' },

  // Girls' First-Cycle High School Campus (دبیرستان دوره اول دخترانه علوم پزشکی شیراز — West of X = -65.0, 0.000m overlap!)
  { id: 'girls_hs_north_rear', minX: -102.0, maxX: -65.0, minY: 0, maxY: 8.6, minZ: -33.5, maxZ: -27.1, category: 'building' },
  { id: 'girls_hs_main_building', minX: -102.0, maxX: -73.2, minY: 0, maxY: 8.6, minZ: -27.1, maxZ: -19.0, category: 'building' },
  { id: 'girls_hs_west_wall', minX: -102.0, maxX: -101.4, minY: 0, maxY: 3.1, minZ: -19.0, maxZ: 21.0, category: 'wall' },
  { id: 'girls_hs_south_building', minX: -83.0, maxX: -65.0, minY: 0, maxY: 7.3, minZ: 17.8, maxZ: 25.0, category: 'building' },
  { id: 'girls_hs_south_wall', minX: -102.0, maxX: -83.0, minY: 0, maxY: 3.3, minZ: 21.0, maxZ: 21.6, category: 'wall' },
];

/**
 * Walkable elevated platforms, exterior stairs & full interior ground floor + expanded Avicenna Hall.
 */
export const WALKABLE_ZONES: WalkableZone[] = [
  // 1. Main Entrance Stage & Dual Side Staircases
  {
    id: 'main_stage_top',
    minX: -4.4,
    maxX: 1.4,
    minZ: -20.7,
    maxZ: -15.9,
    heightAt: () => 1.4,
  },
  {
    id: 'main_stairs_left',
    minX: -7.3,
    maxX: -4.4,
    minZ: -18.4,
    maxZ: -16.0,
    heightAt: (x) => Math.max(0, Math.min(1.4, ((x - -7.3) / 2.9) * 1.4)),
  },
  {
    id: 'main_stairs_right',
    minX: 1.4,
    maxX: 4.3,
    minZ: -18.4,
    maxZ: -16.0,
    heightAt: (x) => Math.max(0, Math.min(1.4, ((4.3 - x) / 2.9) * 1.4)),
  },

  // 1b. Main Interior Lobby, Side Corridor Entrances & Expanded Avicenna Hall Auditorium
  {
    id: 'main_lobby_floor',
    minX: -5.8,
    maxX: 2.8,
    minZ: -37.25,
    maxZ: -20.55,
    heightAt: () => 1.4,
  },
  {
    id: 'lobby_west_corridor',
    minX: -10.1,
    maxX: -5.75,
    minZ: -36.4,
    maxZ: -33.6,
    heightAt: () => 1.4,
  },
  {
    id: 'lobby_east_corridor',
    minX: 2.75,
    maxX: 9.8,
    minZ: -30.5,
    maxZ: -28.3,
    heightAt: () => 1.4,
  },
  // 1c. Expanded Avicenna Hall Threshold, 14 Stepped Tiers (X: 5.20..23.12), Front Apron & Grand Raised Stage
  {
    id: 'avicenna_entry_walkway',
    minX: 2.75,
    maxX: 5.2,
    minZ: -40.45,
    maxZ: -30.95,
    heightAt: () => 1.4,
  },
  {
    id: 'avicenna_stepped_tiers',
    minX: 5.2,
    maxX: 23.12,
    minZ: -40.45,
    maxZ: -30.95,
    heightAt: (x) => {
      const row = Math.max(0, Math.min(13, Math.floor((x - 5.2) / 1.28)));
      return Number((1.4 - (row + 1) * 0.095).toFixed(3));
    },
  },
  {
    id: 'avicenna_front_apron',
    minX: 23.12,
    maxX: 25.7,
    minZ: -40.45,
    maxZ: -30.95,
    heightAt: () => 0.07,
  },
  {
    id: 'avicenna_stage_steps_n',
    minX: 24.75,
    maxX: 25.75,
    minZ: -40.45,
    maxZ: -39.4,
    heightAt: (x) => 0.07 + Math.max(0, Math.min(1, (x - 24.75) / 0.95)) * 0.98,
  },
  {
    id: 'avicenna_stage_steps_s',
    minX: 24.75,
    maxX: 25.75,
    minZ: -32.0,
    maxZ: -30.95,
    heightAt: (x) => 0.07 + Math.max(0, Math.min(1, (x - 24.75) / 0.95)) * 0.98,
  },
  {
    id: 'avicenna_stage_deck',
    minX: 25.7,
    maxX: 29.85,
    minZ: -40.45,
    maxZ: -30.95,
    heightAt: () => 1.05,
  },

  // 2. High School 2nd Cycle Landing & Concrete Ramp-Stairs
  {
    id: 'hs_landing',
    minX: 23.0,
    maxX: 25.8,
    minZ: -18.75,
    maxZ: -16.5,
    heightAt: () => 1.32,
  },
  {
    id: 'hs_stairs',
    minX: 20.2,
    maxX: 23.0,
    minZ: -18.75,
    maxZ: -16.5,
    heightAt: (x) => Math.max(0, Math.min(1.32, ((x - 20.2) / 2.8) * 1.32)),
  },

  // 3. South-East Study/Tech L-Shaped Veranda & North Step
  {
    id: 'se_veranda_north',
    minX: 23.6,
    maxX: 31.0,
    minZ: 15.6,
    maxZ: 17.6,
    heightAt: () => 0.36,
  },
  {
    id: 'se_veranda_west',
    minX: 23.6,
    maxX: 25.9,
    minZ: 17.6,
    maxZ: 25.5,
    heightAt: () => 0.36,
  },
  {
    id: 'se_veranda_north_step',
    minX: 23.8,
    maxX: 30.8,
    minZ: 15.05,
    maxZ: 15.6,
    heightAt: () => 0.18,
  },

  // 4. Mosque Walkable Turf Steps (East Boys' Side & West Girls' Side)
  {
    id: 'mosque_stairs',
    minX: -25.4,
    maxX: -23.2,
    minZ: 16.8,
    maxZ: 19.4,
    heightAt: (x) => Math.max(0, Math.min(1.1, ((-23.2 - x) / 2.2) * 1.1)),
  },
  {
    id: 'girls_mosque_stairs',
    minX: -41.4,
    maxX: -39.2,
    minZ: 11.4,
    maxZ: 13.2,
    heightAt: (x) => Math.max(0, Math.min(1.1, ((x - -41.4) / 2.2) * 1.1)),
  },

  // 5. Girls' Elementary School Main Entrance Stage & Dual Purple-Railed Stairs
  {
    id: 'girls_main_stage',
    minX: -46.4,
    maxX: -40.6,
    minZ: -27.1,
    maxZ: -22.9,
    heightAt: () => 1.4,
  },
  {
    id: 'girls_stairs_west',
    minX: -49.2,
    maxX: -46.4,
    minZ: -25.1,
    maxZ: -23.0,
    heightAt: (x) => Math.max(0, Math.min(1.4, ((x - -49.2) / 2.8) * 1.4)),
  },
  {
    id: 'girls_stairs_east',
    minX: -40.6,
    maxX: -37.8,
    minZ: -25.1,
    maxZ: -23.0,
    heightAt: (x) => Math.max(0, Math.min(1.4, ((-37.8 - x) / 2.8) * 1.4)),
  },

  // 5b. Girls' First-Cycle High School Walkable Gate Step, 4 East Steps, Continuous L-Shaped Elevated Platform (Y=0.68m), 4 South Steps & Exterior Steel Staircase
  {
    id: 'girls_hs_gate_step',
    minX: -68.2,
    maxX: -62.2,
    minZ: -27.1,
    maxZ: -25.25,
    heightAt: () => 0.15,
  },
  {
    id: 'girls_hs_east_steps',
    minX: -71.75,
    maxX: -70.35,
    minZ: -24.1,
    maxZ: -21.35,
    heightAt: (x) => Math.max(0, Math.min(0.68, ((-70.35 - x) / 1.4) * 0.68)),
  },
  {
    id: 'girls_hs_elevated_alley',
    minX: -73.2,
    maxX: -71.75,
    minZ: -26.15,
    maxZ: -19.0,
    heightAt: () => 0.68,
  },
  {
    id: 'girls_hs_main_porch',
    minX: -79.4,
    maxX: -71.75,
    minZ: -19.0,
    maxZ: -17.05,
    heightAt: () => 0.68,
  },
  {
    id: 'girls_hs_main_steps',
    minX: -79.4,
    maxX: -72.0,
    minZ: -17.05,
    maxZ: -15.85,
    heightAt: (_x, z) => Math.max(0, Math.min(0.68, ((-15.85 - z) / 1.2) * 0.68)),
  },
  {
    id: 'girls_hs_west_corridor_ramp',
    minX: -82.4,
    maxX: -79.4,
    minZ: -19.0,
    maxZ: -17.65,
    heightAt: (x) => Math.max(0, Math.min(0.68, ((x - -82.4) / 3.0) * 0.68)),
  },
  {
    id: 'girls_hs_ext_stairs',
    minX: -90.4,
    maxX: -84.4,
    minZ: 18.45,
    maxZ: 20.15,
    heightAt: (x) => Math.max(0, Math.min(3.2, ((x - -90.4) / 6.0) * 3.2)),
  },
  {
    id: 'girls_hs_ext_landing',
    minX: -84.4,
    maxX: -83.0,
    minZ: 18.45,
    maxZ: 20.15,
    heightAt: () => 3.2,
  },

  // 6. Basement Central Wing, Dual Lobby Descending Stairs, Symmetric Corridors & Sadra Conference Hall (Y = -1.40m)
  {
    id: 'basement_ext_stairs',
    minX: -13.55,
    maxX: -11.1,
    minZ: -26.55,
    maxZ: -24.55,
    level: 'transition',
    heightAt: (x) => -Math.max(0, Math.min(1.4, ((x - -13.55) / 2.45) * 1.4)),
  },
  {
    id: 'basement_ext_landing',
    minX: -11.1,
    maxX: -10.45,
    minZ: -26.55,
    maxZ: -24.55,
    level: 'basement',
    heightAt: () => -1.4,
  },
  // BOTH Left & Right Lobby Side Flights descend North onto ONE full-width checkered mid-landing (Y = 0.00)!
  {
    id: 'basement_lobby_flight_left',
    minX: -5.75,
    maxX: -3.35,
    minZ: -40.4,
    maxZ: -37.2,
    level: 'transition',
    heightAt: (_x, z) => Math.max(0, Math.min(1.4, ((z - -40.4) / 3.2) * 1.4)),
  },
  {
    id: 'basement_lobby_flight_right',
    minX: 0.35,
    maxX: 2.75,
    minZ: -40.4,
    maxZ: -37.2,
    level: 'transition',
    heightAt: (_x, z) => Math.max(0, Math.min(1.4, ((z - -40.4) / 3.2) * 1.4)),
  },
  {
    id: 'basement_mid_landing',
    minX: -5.75,
    maxX: 2.75,
    minZ: -42.45,
    maxZ: -40.4,
    level: 'transition',
    heightAt: () => 0.0,
  },
  // Central Wide Descending Flight under Lobby Grand Stairs (Y: 0.00 -> -1.40) straight into Basement Central Hall!
  {
    id: 'basement_central_flight',
    minX: -3.15,
    maxX: 0.15,
    minZ: -40.4,
    maxZ: -36.8,
    level: 'transition',
    heightAt: (_x, z) => -Math.max(0, Math.min(1.4, ((z - -40.4) / 3.6) * 1.4)),
  },
  {
    id: 'basement_central_hall',
    minX: -10.5,
    maxX: 2.8,
    minZ: -36.8,
    maxZ: -24.5,
    level: 'basement',
    heightAt: () => -1.4,
  },
  {
    id: 'basement_se_alcove',
    minX: -0.3,
    maxX: 2.8,
    minZ: -24.5,
    maxZ: -21.95,
    level: 'basement',
    heightAt: () => -1.4,
  },
  // Symmetric Open Left (East) Corridor (`سرویس بهداشتی همکاران` & `کتاب خاموش‌ترین فریاد دانایی`)
  {
    id: 'basement_left_corridor',
    minX: 2.75,
    maxX: 10.2,
    minZ: -36.8,
    maxZ: -34.1,
    level: 'basement',
    heightAt: () => -1.4,
  },
  // Symmetric Open Right (West) / Sadra Corridor
  {
    id: 'basement_sadra_corridor',
    minX: -25.2,
    maxX: -10.45,
    minZ: -36.8,
    maxZ: -34.1,
    level: 'basement',
    heightAt: () => -1.4,
  },
  {
    id: 'basement_sadra_threshold',
    minX: -16.85,
    maxX: -15.55,
    minZ: -37.05,
    maxZ: -36.75,
    level: 'basement',
    heightAt: () => -1.4,
  },
  {
    id: 'sadra_conference_hall',
    minX: -30.6,
    maxX: -14.6,
    minZ: -43.9,
    maxZ: -36.9,
    level: 'basement',
    heightAt: () => -1.4,
  },
];

/**
 * Solid AABB colliders keeping the player out of buildings, walls, kiosks, interior fixtures, and props.
 */
export const CAMPUS_COLLIDERS: AABBCollider[] = [
  // Primary Buildings (Main Building split cleanly around the open 1.90m center doorway X: -2.45..-0.55!)
  // Ground/lobby colliders overlapping the underground Basement Central & Sadra Hall use minY: -0.35 so underground stays clear!
  { id: 'main_building_west', minX: -10.5, maxX: -5.8, minZ: -28.2, maxZ: -20.6, minY: -0.35 },
  { id: 'main_building_east', minX: 2.8, maxX: 20.5, minZ: -28.2, maxZ: -20.6 },
  { id: 'main_portal_pier_w', minX: -5.8, maxX: -2.45, minZ: -21.02, maxZ: -20.55, minY: -0.35 },
  { id: 'main_portal_pier_e', minX: -0.55, maxX: 2.8, minZ: -21.02, maxZ: -20.55, minY: -0.35 },

  // Interior Lobby & Side Corridor Perimeter Walls (minY: -0.35 isolates underground Basement & Left Corridor!)
  { id: 'lobby_wall_w_mid', minX: -6.2, maxX: -5.8, minZ: -33.6, maxZ: -28.2, minY: -0.35 },
  { id: 'lobby_wall_w_north', minX: -6.2, maxX: -5.78, minZ: -43.0, maxZ: -36.4, minY: -0.35 },
  { id: 'west_corr_north', minX: -10.5, maxX: -5.8, minZ: -37.0, maxZ: -36.4, minY: 0.5 },
  { id: 'west_corr_south', minX: -10.5, maxX: -5.8, minZ: -33.6, maxZ: -33.0, minY: -0.35 },
  { id: 'west_corr_end', minX: -10.5, maxX: -9.9, minZ: -36.4, maxZ: -33.6, minY: -0.35 },
  { id: 'lobby_wall_e_south_of_av', minX: 2.8, maxX: 3.2, minZ: -34.7, maxZ: -30.5, minY: -0.35 },
  { id: 'lobby_wall_e_north_of_av', minX: 2.8, maxX: 3.2, minZ: -43.0, maxZ: -36.5, minY: -0.35 },
  { id: 'east_corr_north', minX: 2.8, maxX: 10.4, minZ: -30.7, maxZ: -30.5, minY: -0.35 },
  { id: 'east_corr_south', minX: 2.8, maxX: 10.4, minZ: -28.3, maxZ: -28.0, minY: -0.35 },
  { id: 'east_corr_end', minX: 9.8, maxX: 10.4, minZ: -30.5, maxZ: -28.3, minY: -0.35 },
  { id: 'lobby_wall_north', minX: -6.2, maxX: 3.2, minZ: -43.0, maxZ: -42.45 },

  // Central Ascending Grand Stairs Strictly Blocked (minY: 0.65 keeps BOTH Left & Right descending flights AND central basement stairs underneath 100% open!)
  { id: 'grand_stairs_blocked', minX: -3.35, maxX: 0.35, minZ: -42.6, maxZ: -37.15, minY: 0.65 },
  // Flanking White Handrails / Parapets separating Left & Right Descending Flights from the Central Basement Flight
  { id: 'basement_central_rail_w', minX: -3.36, maxX: -3.16, minZ: -40.4, maxZ: -36.9, maxY: 1.9 },
  { id: 'basement_central_rail_e', minX: 0.16, maxX: 0.36, minZ: -40.4, maxZ: -36.9, maxY: 1.9 },

  // Expanded Avicenna Hall Interior Perimeter Walls & Left/Right Seat Banks (minY: -0.35 keeps underground Left Corridor completely clear!)
  { id: 'avicenna_wall_north', minX: 3.2, maxX: 30.2, minZ: -40.7, maxZ: -40.42, minY: -0.35 },
  { id: 'avicenna_wall_south', minX: 3.2, maxX: 30.2, minZ: -30.98, maxZ: -30.7, minY: -0.35 },
  { id: 'avicenna_wall_east', minX: 29.75, maxX: 30.2, minZ: -40.7, maxZ: -30.7, minY: -0.35 },
  { id: 'avicenna_seats_north', minX: 5.22, maxX: 23.08, minZ: -40.42, maxZ: -36.62, minY: -0.35 },
  { id: 'avicenna_seats_south', minX: 5.22, maxX: 23.08, minZ: -34.58, maxZ: -30.98, minY: -0.35 },
  { id: 'avicenna_stage_curtains_n', minX: 25.75, maxX: 29.8, minZ: -40.42, maxZ: -38.95, minY: -0.35 },
  { id: 'avicenna_stage_curtains_s', minX: 25.75, maxX: 29.8, minZ: -32.25, maxZ: -30.98, minY: -0.35 },

  // Interior Lobby Furniture & Fixtures (Vitrines, Reading Station, Reception Desk, West Corridor Wood Bench)
  { id: 'lobby_vitrines_west', minX: -5.8, maxX: -5.08, minZ: -29.2, maxZ: -21.05, minY: -0.35 },
  { id: 'lobby_reception_east', minX: 1.92, maxX: 2.8, minZ: -24.0, maxZ: -21.05, minY: -0.35 },
  { id: 'lobby_west_corr_bench', minX: -8.42, maxX: -6.58, minZ: -34.2, maxZ: -33.6, minY: 0.5 },

  { id: 'nw_wing', minX: -27.4, maxX: -10.5, minZ: -33.5, maxZ: -27.1, minY: -0.35 },
  { id: 'hs_building', minX: 20.6, maxX: 31.1, minZ: -26.4, maxZ: -18.8 },
  { id: 'se_study_ground', minX: 25.9, maxX: 31.1, minZ: 17.6, maxZ: 25.6 },
  { id: 'mosque_body', minX: -39.2, maxX: -25.4, minZ: 11.2, maxZ: 21.2 },
  { id: 'mosque_mural_wall', minX: -25.4, maxX: -23.6, minZ: 11.2, maxZ: 15.6 },
  { id: 'guardhouse', minX: -27.4, maxX: -23.8, minZ: 21.2, maxZ: 24.2 },
  { id: 'front_gate', minX: -23.8, maxX: -20.2, minZ: 23.7, maxZ: 24.3 },
  { id: 'utility_room', minX: -20.2, maxX: -17.6, minZ: 22.8, maxZ: 25.6 },
  { id: 'restroom_block', minX: -17.6, maxX: 2.0, minZ: 23.3, maxZ: 25.6 },

  // South Kiosks & Buffet
  { id: 'buffet_kiosk', minX: 3.4, maxX: 8.2, minZ: 22.2, maxZ: 25.0 },
  { id: 'buffet_gate', minX: 2.0, maxX: 3.4, minZ: 23.8, maxZ: 24.2 },
  { id: 'blue_conex', minX: 9.8, maxX: 15.3, minZ: 22.5, maxZ: 25.2 },
  { id: 'rainbow_conex', minX: 15.6, maxX: 20.4, minZ: 22.5, maxZ: 25.2 },
  { id: 'se_side_door_wall', minX: 20.8, maxX: 22.6, minZ: 24.2, maxZ: 24.8 },

  // Dividing Wall, West Wall Hedge + Autumn Trees, Open Connecting Passage Piers & Ivy Fence
  { id: 'west_wall_hedge', minX: -27.4, maxX: -25.05, minZ: -22.2, maxZ: 11.2 },
  { id: 'back_pass_pier_s', minX: -27.4, maxX: -26.8, minZ: -25.15, maxZ: -22.2 },
  { id: 'back_pass_pier_n', minX: -27.4, maxX: -26.8, minZ: -27.1, maxZ: -26.55 },
  { id: 'ivy_north_fence', minX: -26.8, maxX: -16.2, minZ: -24.1, maxZ: -22.0, minY: -0.35 },
  { id: 'east_wall', minX: 31.1, maxX: 31.7, minZ: -18.8, maxZ: 25.6 },
  { id: 'south_wall', minX: -23.8, maxX: 31.7, minZ: 25.6, maxZ: 26.2 },

  // Main Entrance Planter, LED Column, Canopy Seating, Right Awning Posts & Basement Citrus Planter
  { id: 'main_planter', minX: -4.1, maxX: 1.1, minZ: -15.9, maxZ: -13.3 },
  { id: 'led_column', minX: -6.65, maxX: -5.75, minZ: -15.25, maxZ: -14.35 },
  { id: 'canopy_seating', minX: -10.3, maxX: -4.45, minZ: -20.6, maxZ: -18.45, minY: -0.35 },
  { id: 'right_awning_post_w', minX: 4.58, maxX: 4.86, minZ: -18.99, maxZ: -18.71 },
  { id: 'right_awning_post_e', minX: 6.74, maxX: 7.02, minZ: -18.99, maxZ: -18.71 },
  { id: 'citrus_planter', minX: -13.15, maxX: -10.55, minZ: -24.0, maxZ: -19.2, minY: -0.35 },

  // Exterior Basement Stairwell Retaining Curbs + Guardrails (solid up to Y=1.2 so players cannot walk through rails!)
  { id: 'basement_ext_curb_n', minX: -13.6, maxX: -10.5, minZ: -26.76, maxZ: -26.52, maxY: 1.2 },
  { id: 'basement_ext_curb_s', minX: -13.6, maxX: -10.5, minZ: -24.58, maxZ: -24.34, maxY: 1.2 },

  // Solid Staircase Handrail & Balustrade Colliders across Boys', HS, Mosque & Girls' Stairs (Bug 2b: never walk through railings!)
  { id: 'rail_main_stage_front', minX: -4.46, maxX: 1.46, minZ: -16.06, maxZ: -15.84 },
  { id: 'rail_main_stairs_l_s', minX: -7.0, maxX: -4.4, minZ: -16.12, maxZ: -15.92 },
  { id: 'rail_main_stairs_l_n', minX: -7.0, maxX: -4.4, minZ: -18.48, maxZ: -18.28 },
  { id: 'rail_main_stairs_r_s', minX: 1.4, maxX: 4.0, minZ: -16.12, maxZ: -15.92 },
  { id: 'rail_main_stairs_r_n', minX: 1.4, maxX: 4.0, minZ: -18.48, maxZ: -18.28 },
  { id: 'rail_hs_stairs_front', minX: 20.18, maxX: 25.84, minZ: -16.64, maxZ: -16.44 },
  { id: 'rail_hs_landing_east', minX: 25.66, maxX: 25.88, minZ: -18.75, maxZ: -16.48 },
  { id: 'rail_mosque_stairs_s', minX: -25.4, maxX: -23.18, minZ: 19.32, maxZ: 19.52 },
  { id: 'rail_mosque_stairs_n', minX: -25.4, maxX: -23.18, minZ: 16.68, maxZ: 16.88 },
  { id: 'rail_girls_stage_front', minX: -46.46, maxX: -40.54, minZ: -23.02, maxZ: -22.8 },
  { id: 'rail_girls_stairs_w_s', minX: -49.24, maxX: -46.4, minZ: -23.1, maxZ: -22.9 },
  { id: 'rail_girls_stairs_w_n', minX: -49.24, maxX: -46.4, minZ: -25.2, maxZ: -25.0 },
  { id: 'rail_girls_stairs_e_s', minX: -40.6, maxX: -37.76, minZ: -23.1, maxZ: -22.9 },
  { id: 'rail_girls_stairs_e_n', minX: -40.6, maxX: -37.76, minZ: -25.2, maxZ: -25.0 },

  // Basement Central Hall Perimeter Walls & Fixtures (maxY: -0.35 so ground/lobby never collide!)
  { id: 'basement_hall_east', minX: 2.78, maxX: 3.12, minZ: -34.1, maxZ: -24.5, maxY: -0.35 },
  { id: 'basement_hall_south_w', minX: -10.65, maxX: -0.3, minZ: -24.52, maxZ: -24.15, maxY: -0.35 },
  { id: 'basement_se_alcove_w', minX: -0.58, maxX: -0.28, minZ: -24.52, maxZ: -21.85, maxY: -0.35 },
  { id: 'basement_se_alcove_s', minX: -0.55, maxX: 3.1, minZ: -21.98, maxZ: -21.62, maxY: -0.35 },
  { id: 'basement_se_alcove_e', minX: 2.78, maxX: 3.12, minZ: -24.52, maxZ: -21.85, maxY: -0.35 },
  { id: 'basement_hall_north_w', minX: -10.65, maxX: -3.15, minZ: -37.1, maxZ: -36.76, maxY: -0.35 },
  { id: 'basement_hall_north_e', minX: 0.15, maxX: 2.85, minZ: -37.1, maxZ: -36.76, maxY: -0.35 },
  // West wall of Basement Hall: Glass Sliding Door sits FLUSH at SW corner (Z: -26.55..-24.55 -> ZERO South stub!),
  // solid striped wall runs Z: -34.10..-26.55, and North of -34.10 opens directly into Right/Sadra Corridor!
  { id: 'basement_hall_west_mid', minX: -10.8, maxX: -10.48, minZ: -34.1, maxZ: -26.55, maxY: -0.35 },
  // Basement Hall Props (ATM inside Left Corridor entrance path, Water Dispenser, Waiting Lounge, Plants & Bin)
  { id: 'basement_atm', minX: 2.88, maxX: 3.6, minZ: -34.84, maxZ: -34.1, maxY: -0.35 },
  { id: 'basement_water_cooler', minX: -10.5, maxX: -9.88, minZ: -28.0, maxZ: -26.95, maxY: -0.35 },
  { id: 'basement_west_plant', minX: -10.5, maxX: -9.92, minZ: -28.78, maxZ: -28.22, maxY: -0.35 },
  { id: 'basement_west_chair_table', minX: -10.5, maxX: -9.62, minZ: -33.85, maxZ: -32.05, maxY: -0.35 },
  { id: 'basement_east_plants_bin', minX: 2.2, maxX: 2.8, minZ: -33.88, maxZ: -28.92, maxY: -0.35 },

  // Symmetric Open Left (East) Corridor Walls & Props (`کتاب خاموش‌ترین فریاد دانایی` & `سرویس بهداشتی همکاران`)
  { id: 'basement_left_corr_n', minX: 2.8, maxX: 10.5, minZ: -37.12, maxZ: -36.78, maxY: -0.35 },
  { id: 'basement_left_corr_s', minX: 2.8, maxX: 10.5, minZ: -34.12, maxZ: -33.78, maxY: -0.35 },
  { id: 'basement_left_corr_e', minX: 10.18, maxX: 10.52, minZ: -37.12, maxZ: -33.78, maxY: -0.35 },
  { id: 'basement_left_corr_table', minX: 6.4, maxX: 8.6, minZ: -34.62, maxZ: -34.1, maxY: -0.35 },
  { id: 'basement_left_corr_banner', minX: 9.35, maxX: 10.2, minZ: -34.98, maxZ: -34.1, maxY: -0.35 },
  { id: 'basement_left_corr_heater', minX: 9.65, maxX: 10.2, minZ: -36.8, maxZ: -36.05, maxY: -0.35 },

  // Symmetric Open Right (West) / Sadra Corridor Walls, Plants, Chair & Far-West Lounge (maxY: -0.35)
  { id: 'sadra_corr_south', minX: -25.4, maxX: -10.5, minZ: -34.12, maxZ: -33.78, maxY: -0.35 },
  // Corridor North Wall split cleanly around animated Sadra Hall Doorway (X: -16.84..-15.56)
  { id: 'sadra_corr_north_e', minX: -15.56, maxX: -10.5, minZ: -37.02, maxZ: -36.78, maxY: -0.35 },
  { id: 'sadra_corr_north_w', minX: -25.4, maxX: -16.84, minZ: -37.02, maxZ: -36.78, maxY: -0.35 },
  { id: 'sadra_corr_south_plant', minX: -11.68, maxX: -11.12, minZ: -34.72, maxZ: -34.1, maxY: -0.35 },
  { id: 'sadra_corr_north_plant', minX: -14.48, maxX: -13.92, minZ: -36.8, maxZ: -36.16, maxY: -0.35 },
  { id: 'sadra_corr_south_chair', minX: -16.48, maxX: -15.82, minZ: -34.84, maxZ: -34.1, maxY: -0.35 },
  { id: 'sadra_corr_west_lounge', minX: -25.4, maxX: -23.15, minZ: -36.8, maxZ: -34.1, maxY: -0.35 },

  // Sadra Conference Hall (`سالن جلسات صدرا — 2P13`) Walls & Executive Furniture (maxY: -0.35)
  { id: 'sadra_wall_west', minX: -30.95, maxX: -30.58, minZ: -44.05, maxZ: -36.75, maxY: -0.35 },
  { id: 'sadra_wall_east', minX: -14.62, maxX: -14.25, minZ: -44.05, maxZ: -36.75, maxY: -0.35 },
  { id: 'sadra_wall_north', minX: -30.95, maxX: -14.25, minZ: -44.25, maxZ: -43.88, maxY: -0.35 },
  { id: 'sadra_wall_south_e', minX: -15.56, maxX: -14.25, minZ: -37.02, maxZ: -36.78, maxY: -0.35 },
  { id: 'sadra_wall_south_w', minX: -30.95, maxX: -16.84, minZ: -37.02, maxZ: -36.78, maxY: -0.35 },
  // 11.6m Walnut Conference Table + 16 Swivel Chairs (leaves ~1.1m walkable aisle all the way around!)
  { id: 'sadra_conf_table_chairs', minX: -29.3, maxX: -16.8, minZ: -41.82, maxZ: -38.98, maxY: -0.35 },
  // North & South Perimeter Visitor Chair Strips, Standing Flags & East Storage Credenza
  { id: 'sadra_visitors_north', minX: -29.1, maxX: -16.5, minZ: -43.9, maxZ: -43.08, maxY: -0.35 },
  { id: 'sadra_visitors_south', minX: -29.1, maxX: -18.3, minZ: -37.72, maxZ: -36.9, maxY: -0.35 },
  { id: 'sadra_east_credenza', minX: -15.12, maxX: -14.6, minZ: -43.65, maxZ: -41.92, maxY: -0.35 },
  { id: 'sadra_flag_sw', minX: -30.58, maxX: -29.92, minZ: -38.58, maxZ: -37.92, maxY: -0.35 },
  { id: 'sadra_flag_nw', minX: -30.58, maxX: -29.92, minZ: -42.88, maxZ: -42.22, maxY: -0.35 },

  // Stone Drinking Fountain, Water Cooler, East Strip Trees & SE Veranda Planter Trees
  { id: 'stone_fountain_zone', minX: 29.7, maxX: 31.1, minZ: 7.2, maxZ: 12.7 },
  { id: 'east_soil_strip_trees', minX: 29.85, maxX: 31.1, minZ: 13.0, maxZ: 15.2 },
  { id: 'se_planter_bed_west', minX: 23.0, maxX: 23.7, minZ: 16.0, maxZ: 25.2, maxY: 0.45 },
  { id: 'se_planter_tree_n', minX: 23.05, maxX: 23.75, minZ: 16.55, maxZ: 17.25 },
  { id: 'se_planter_tree_s', minX: 23.05, maxX: 23.75, minZ: 23.95, maxZ: 24.65 },

  // Boys' Courtyard Trees (North Main Building Cypresses & Green Trees, Mosque Cypresses/Bougainvillea, East & South Autumn Trees)
  { id: 'tree_north_cypress_w', minX: 7.42, maxX: 8.18, minZ: -19.48, maxZ: -18.72 },
  { id: 'tree_north_green_1', minX: 9.62, maxX: 10.38, minZ: -19.48, maxZ: -18.72 },
  { id: 'tree_north_cypress_e', minX: 12.02, maxX: 12.78, minZ: -19.48, maxZ: -18.72 },
  { id: 'tree_north_green_2', minX: 14.82, maxX: 15.58, minZ: -19.48, maxZ: -18.72 },
  { id: 'tree_north_green_3', minX: 18.32, maxX: 19.08, minZ: -19.48, maxZ: -18.72 },
  { id: 'tree_mosque_cypress_s', minX: -24.95, maxX: -23.95, minZ: 19.65, maxZ: 20.55 },
  { id: 'tree_mosque_cypress_n', minX: -24.95, maxX: -23.45, minZ: 15.45, maxZ: 16.6 },
  { id: 'tree_east_autumn_1', minX: 29.85, maxX: 31.1, minZ: -13.4, maxZ: -12.6 },
  { id: 'tree_east_autumn_2', minX: 29.85, maxX: 31.1, minZ: -10.6, maxZ: -9.8 },
  { id: 'tree_east_autumn_3', minX: 29.85, maxX: 31.1, minZ: -8.4, maxZ: -7.6 },
  { id: 'tree_east_autumn_4', minX: 29.85, maxX: 31.1, minZ: -4.55, maxZ: -3.75 },
  { id: 'tree_east_autumn_5', minX: 29.85, maxX: 31.1, minZ: -0.4, maxZ: 0.4 },
  { id: 'tree_south_autumn_1', minX: -19.25, maxX: -18.45, minZ: 21.15, maxZ: 21.95 },
  { id: 'tree_south_autumn_2', minX: -15.05, maxX: -14.25, minZ: 21.25, maxZ: 22.05 },
  { id: 'tree_south_autumn_3', minX: -6.6, maxX: -5.8, minZ: 21.25, maxZ: 22.05 },
  { id: 'tree_south_autumn_4', minX: -0.85, maxX: -0.05, minZ: 21.25, maxZ: 22.05 },

  // Sports Equipment, Mini-Tennis Net, Centered Volleyball Posts, Flagpoles & Ping-Pong Tables (in front of Blue Conex X=12.55!)
  { id: 'futsal_goal_north', minX: -18.3, maxX: -15.1, minZ: -17.9, maxZ: -16.5 },
  { id: 'futsal_goal_south', minX: -18.3, maxX: -15.1, minZ: 14.1, maxZ: 15.5 },
  { id: 'bball_hoop_north', minX: 11.1, maxX: 12.9, minZ: -15.5, maxZ: -14.6 },
  { id: 'bball_hoop_south', minX: 11.1, maxX: 12.9, minZ: 14.6, maxZ: 15.5 },
  { id: 'east_mini_tennis_net', minX: 23.15, maxX: 27.25, minZ: -0.18, maxZ: 0.18 },
  { id: 'pingpong_north', minX: 11.15, maxX: 13.95, minZ: 16.65, maxZ: 18.35 },
  { id: 'pingpong_south', minX: 11.15, maxX: 13.95, minZ: 19.25, maxZ: 20.95 },
  { id: 'hs_flagpole_w', minX: 19.94, maxX: 20.26, minZ: -16.41, maxZ: -16.09 },
  { id: 'hs_flagpole_e', minX: 25.49, maxX: 25.81, minZ: -16.41, maxZ: -16.09 },

  // High School Curb Planter Zone, Orange Recycling Bin & SE WC Privacy Screen
  { id: 'hs_curb_trees', minX: 26.2, maxX: 30.8, minZ: -18.7, maxZ: -17.1 },
  { id: 'hs_orange_bin', minX: 25.74, maxX: 26.36, minZ: -17.71, maxZ: -17.19 },
  { id: 'se_wc_screen', minX: 24.84, maxX: 25.92, minZ: 17.58, maxZ: 20.28 },

  // Boys' Courtyard 18 Colorful 3-Seater Benches & 5 Courtyard Trash / Charity Bins
  { id: 'bench_main_front', minX: 2.2, maxX: 4.0, minZ: -15.12, maxZ: -14.48 },
  { id: 'bench_north_1', minX: 7.5, maxX: 9.3, minZ: -17.92, maxZ: -17.28 },
  { id: 'bench_north_2', minX: 10.9, maxX: 12.7, minZ: -17.92, maxZ: -17.28 },
  { id: 'bench_north_3', minX: 15.9, maxX: 17.7, minZ: -17.92, maxZ: -17.28 },
  { id: 'bench_futsal_nw_1', minX: -21.3, maxX: -19.5, minZ: -21.52, maxZ: -20.88 },
  { id: 'bench_futsal_nw_2', minX: -19.1, maxX: -17.3, minZ: -21.52, maxZ: -20.88 },
  { id: 'bench_south_1', minX: -18.1, maxX: -16.3, minZ: 21.98, maxZ: 22.62 },
  { id: 'bench_south_2', minX: -13.5, maxX: -11.7, minZ: 21.98, maxZ: 22.62 },
  { id: 'bench_south_3', minX: -9.1, maxX: -7.3, minZ: 21.98, maxZ: 22.62 },
  { id: 'bench_south_4', minX: -3.5, maxX: -1.7, minZ: 21.98, maxZ: 22.62 },
  { id: 'bench_se_veranda', minX: 21.83, maxX: 22.47, minZ: 18.7, maxZ: 20.5 },
  { id: 'bench_east_1', minX: 29.48, maxX: 30.12, minZ: -6.9, maxZ: -5.1 },
  { id: 'bench_east_2', minX: 29.48, maxX: 30.12, minZ: -3.1, maxZ: -1.3 },
  { id: 'bench_east_3', minX: 29.48, maxX: 30.12, minZ: 1.3, maxZ: 3.1 },
  { id: 'bench_east_4', minX: 29.48, maxX: 30.12, minZ: 3.5, maxZ: 5.3 },
  { id: 'bench_east_5', minX: 29.48, maxX: 30.12, minZ: 5.5, maxZ: 7.3 },
  { id: 'bench_hs_1', minX: 28.82, maxX: 30.38, minZ: -16.12, maxZ: -15.08 },
  { id: 'bench_hs_2', minX: 27.18, maxX: 28.82, minZ: -16.68, maxZ: -15.72 },
  { id: 'yard_bin_south', minX: -10.68, maxX: -10.12, minZ: 21.97, maxZ: 22.53 },
  { id: 'yard_bin_nw', minX: -16.78, maxX: -16.22, minZ: -21.53, maxZ: -20.97 },
  { id: 'yard_bin_north', minX: 6.02, maxX: 6.58, minZ: -17.88, maxZ: -17.32 },
  { id: 'yard_bin_hs', minX: 30.07, maxX: 30.63, minZ: -15.08, maxZ: -14.52 },
  { id: 'utility_goodbin', minX: -19.9, maxX: -19.2, minZ: 22.05, maxZ: 22.65 },

  // Girls' Elementary School Buildings, Perimeter Walls, Planters, Fences, Columns & Aligned Sports Props
  { id: 'girls_main_building', minX: -65.0, maxX: -27.4, minZ: -33.5, maxZ: -27.1, minY: -0.35 },
  { id: 'girls_planter_ne', minX: -37.25, maxX: -30.15, minZ: -27.1, maxZ: -26.32 },
  { id: 'girls_planter_nw', minX: -61.85, maxX: -50.15, minZ: -27.1, maxZ: -26.32 },
  { id: 'girls_north_bench_w', minX: -61.2, maxX: -59.6, minZ: -25.8, maxZ: -25.3 },
  { id: 'girls_north_bench_e', minX: -55.3, maxX: -53.7, minZ: -25.8, maxZ: -25.3 },
  { id: 'girls_rockery_fenced', minX: -31.12, maxX: -27.4, minZ: -22.22, maxZ: -15.98 },
  { id: 'girls_east_canopy_benches', minX: -28.8, maxX: -27.4, minZ: -15.4, maxZ: 6.4 },
  { id: 'girls_east_col_0', minX: -30.72, maxX: -30.44, minZ: -15.74, maxZ: -15.46 },
  { id: 'girls_east_col_1', minX: -30.72, maxX: -30.44, minZ: -12.1, maxZ: -11.82 },
  { id: 'girls_east_col_2', minX: -30.72, maxX: -30.44, minZ: -8.46, maxZ: -8.18 },
  { id: 'girls_east_col_3', minX: -30.72, maxX: -30.44, minZ: -4.82, maxZ: -4.54 },
  { id: 'girls_east_col_4', minX: -30.72, maxX: -30.44, minZ: -1.18, maxZ: -0.9 },
  { id: 'girls_east_col_5', minX: -30.72, maxX: -30.44, minZ: 2.46, maxZ: 2.74 },
  { id: 'girls_east_col_6', minX: -30.72, maxX: -30.44, minZ: 6.1, maxZ: 6.38 },
  { id: 'girls_east_service_room', minX: -30.4, maxX: -27.4, minZ: 6.6, maxZ: 11.2 },
  { id: 'girls_mosque_fountain', minX: -32.95, maxX: -30.55, minZ: 10.0, maxZ: 11.2 },
  { id: 'girls_mosque_bball_hoop', minX: -38.65, maxX: -38.05, minZ: 10.3, maxZ: 11.15 },
  { id: 'girls_mosque_west_benches', minX: -39.95, maxX: -39.2, minZ: 14.5, maxZ: 20.5 },
  { id: 'girls_west_wall_south', minX: -65.0, maxX: -64.4, minZ: -25.25, maxZ: 19.5 },
  { id: 'girls_west_veranda_benches', minX: -64.4, maxX: -62.5, minZ: -23.4, maxZ: 12.2 },
  { id: 'girls_west_col_0', minX: -61.36, maxX: -61.08, minZ: -22.74, maxZ: -22.46 },
  { id: 'girls_west_col_1', minX: -61.36, maxX: -61.08, minZ: -18.96, maxZ: -18.68 },
  { id: 'girls_west_col_2', minX: -61.36, maxX: -61.08, minZ: -15.18, maxZ: -14.9 },
  { id: 'girls_west_col_3', minX: -61.36, maxX: -61.08, minZ: -11.4, maxZ: -11.12 },
  { id: 'girls_west_col_4', minX: -61.36, maxX: -61.08, minZ: -7.62, maxZ: -7.34 },
  { id: 'girls_west_col_5', minX: -61.36, maxX: -61.08, minZ: -3.84, maxZ: -3.56 },
  { id: 'girls_west_col_6', minX: -61.36, maxX: -61.08, minZ: -0.06, maxZ: 0.22 },
  { id: 'girls_west_col_7', minX: -61.36, maxX: -61.08, minZ: 3.72, maxZ: 4.0 },
  { id: 'girls_west_col_8', minX: -61.36, maxX: -61.08, minZ: 7.5, maxZ: 7.78 },
  { id: 'girls_west_col_9', minX: -61.36, maxX: -61.08, minZ: 11.28, maxZ: 11.56 },
  { id: 'girls_south_annex', minX: -65.0, maxX: -42.0, minZ: 19.5, maxZ: 25.6 },
  { id: 'girls_south_gate', minX: -42.0, maxX: -39.2, minZ: 21.2, maxZ: 21.8 },
  { id: 'girls_south_perimeter', minX: -39.2, maxX: -27.4, minZ: 25.6, maxZ: 26.2 },
  { id: 'girls_flagpole_w', minX: -46.31, maxX: -45.99, minZ: -22.36, maxZ: -22.04 },
  { id: 'girls_flagpole_c', minX: -43.66, maxX: -43.34, minZ: -22.06, maxZ: -21.74 },
  { id: 'girls_flagpole_e', minX: -41.01, maxX: -40.69, minZ: -22.36, maxZ: -22.04 },
  { id: 'girls_led_column', minX: -53.05, maxX: -52.15, minZ: -25.55, maxZ: -24.65 },
  { id: 'girls_bball_hoop_n', minX: -48.95, maxX: -48.25, minZ: -19.55, maxZ: -18.85 },
  { id: 'girls_futsal_goal_n', minX: -58.95, maxX: -56.05, minZ: -25.25, maxZ: -24.0 },
  { id: 'girls_futsal_goal_s', minX: -58.95, maxX: -56.05, minZ: 15.4, maxZ: 16.65 },
  { id: 'girls_rockery_bin', minX: -31.25, maxX: -30.65, minZ: -15.85, maxZ: -15.25 },
  { id: 'girls_west_bin_n', minX: -61.8, maxX: -61.2, minZ: -24.1, maxZ: -23.5 },
  { id: 'girls_west_bin_s', minX: -61.8, maxX: -61.2, minZ: 12.5, maxZ: 13.1 },
  { id: 'girls_fountain_bin', minX: -33.42, maxX: -32.94, minZ: 10.44, maxZ: 10.92 },

  // Girls' First-Cycle High School (دبیرستان دوره اول دخترانه) Buildings, NE Vestibule, Planters, Dugouts, Sports & Exterior Stairs
  { id: 'girls_hs_north_rear', minX: -102.0, maxX: -65.0, minZ: -33.5, maxZ: -27.1 },
  { id: 'girls_hs_main_building', minX: -102.0, maxX: -73.2, minZ: -27.1, maxZ: -19.0 },
  { id: 'girls_hs_west_wall', minX: -102.0, maxX: -101.4, minZ: -19.0, maxZ: 21.0 },
  { id: 'girls_hs_south_building', minX: -83.0, maxX: -65.0, minZ: 17.8, maxZ: 25.0 },
  { id: 'girls_hs_south_wall', minX: -102.0, maxX: -83.0, minZ: 21.0, maxZ: 21.6 },
  { id: 'girls_hs_ne_north_planter', minX: -71.75, maxX: -68.9, minZ: -26.35, maxZ: -24.1 },
  { id: 'girls_hs_fountain', minX: -66.95, maxX: -65.0, minZ: -24.75, maxZ: -22.15 },
  { id: 'girls_hs_planter_east', minX: -71.75, maxX: -68.15, minZ: -21.35, maxZ: -16.65 },
  { id: 'girls_hs_planter_west', minX: -82.4, maxX: -79.4, minZ: -17.65, maxZ: -15.85 },
  { id: 'girls_hs_nw_garden', minX: -101.4, maxX: -82.4, minZ: -17.65, maxZ: -15.85 },
  { id: 'girls_hs_nw_benches', minX: -87.7, maxX: -82.5, minZ: -15.8, maxZ: -15.05 },
  { id: 'girls_hs_dugout_n', minX: -66.55, maxX: -65.0, minZ: -15.45, maxZ: -10.55 },
  { id: 'girls_hs_futsal_e', minX: -66.25, maxX: -65.0, minZ: -10.35, maxZ: -7.65 },
  { id: 'girls_hs_east_bin', minX: -65.8, maxX: -65.1, minZ: -7.55, maxZ: -6.95 },
  { id: 'girls_hs_dugout_s', minX: -66.55, maxX: -65.0, minZ: -6.95, maxZ: -1.75 },
  { id: 'girls_hs_east_veranda_benches', minX: -65.65, maxX: -65.0, minZ: -1.5, maxZ: 14.8 },
  { id: 'girls_hs_east_col_0', minX: -67.3, maxX: -67.0, minZ: -1.35, maxZ: -1.05 },
  { id: 'girls_hs_east_col_1', minX: -67.3, maxX: -67.0, minZ: 2.55, maxZ: 2.85 },
  { id: 'girls_hs_east_col_2', minX: -67.3, maxX: -67.0, minZ: 6.45, maxZ: 6.75 },
  { id: 'girls_hs_east_col_3', minX: -67.3, maxX: -67.0, minZ: 10.35, maxZ: 10.65 },
  { id: 'girls_hs_east_col_4', minX: -67.3, maxX: -67.0, minZ: 14.25, maxZ: 14.55 },
  { id: 'girls_hs_futsal_w', minX: -91.55, maxX: -90.45, minZ: -10.35, maxZ: -7.65 },
  { id: 'girls_hs_bball_n', minX: -96.45, maxX: -95.95, minZ: -15.6, maxZ: -15.1 },
  { id: 'girls_hs_bball_s', minX: -96.45, maxX: -95.95, minZ: 17.4, maxZ: 17.9 },
  { id: 'girls_hs_vb_net', minX: -77.72, maxX: -77.28, minZ: -0.5, maxZ: 8.5 },
  { id: 'girls_hs_ext_stair_rail_n', minX: -90.4, maxX: -83.0, minZ: 18.22, maxZ: 18.45 },
  { id: 'girls_hs_ext_stair_fence_s', minX: -90.4, maxX: -83.0, minZ: 20.15, maxZ: 20.42 },
  { id: 'girls_hs_stair_bench', minX: -85.95, maxX: -84.25, minZ: 17.75, maxZ: 18.3 },
  { id: 'girls_hs_stair_bin', minX: -87.7, maxX: -87.0, minZ: 17.75, maxZ: 18.3 },
  { id: 'girls_hs_sw_garden', minX: -101.4, maxX: -91.65, minZ: 18.25, maxZ: 21.0 },

  // 50-Project Exhibition Booth Rows & Overhead School Archway Pillars
  ...EXHIBITION_ROW_COLLIDERS,
];

/**
 * 20 carefully framed, unobstructed viewpoints (Boys', Girls' Elementary & Girls' First-Cycle High School + Interior + Avicenna + Basement + Sadra Hall).
 */
export const VIEWPOINTS: ViewpointConfig[] = [
  { id: 'center', label: 'حیاط مرکزی و نمایشگاه', pos: [-3.0, 17.5], yaw: 0.0, pitch: 0.04 },
  { id: 'boys_expo', label: 'غرفه‌های دبیرستان پسرانه', pos: [-3.0, -3.2], yaw: 0.0, pitch: 0.03 },
  { id: 'girls_expo', label: 'غرفه‌های دبستان دخترانه', pos: [-42.4, 2.5], yaw: 0.0, pitch: 0.03 },
  { id: 'girls_hs_expo', label: 'غرفه‌های دبیرستان دخترانه', pos: [-77.3, -8.4], yaw: 0.0, pitch: 0.04 },
  { id: 'girls_hs_yard', label: 'حیاط دبیرستان دخترانه', pos: [-88.8, 12.2], yaw: -0.42, pitch: 0.05 },
  { id: 'girls_hs_passage', label: 'ورودی دبیرستان دخترانه', pos: [-62.4, -26.16], yaw: Math.PI / 2, pitch: 0.04 },
  { id: 'lobby', label: 'سالن ورودی (داخل)', pos: [-1.5, -21.2], yaw: 0.0, pitch: -0.02 },
  { id: 'avicenna', label: 'دم در سالن ابن سینا', pos: [-0.8, -35.6], yaw: -Math.PI / 2 + 0.05, pitch: 0.0 },
  { id: 'avicenna_inside', label: 'داخل سالن ابن سینا', pos: [4.6, -35.6], yaw: -Math.PI / 2, pitch: -0.04 },
  { id: 'basement_central', label: 'زیرزمین (بخش مرکزی)', pos: [-1.5, -35.45], spawnY: -1.4, yaw: Math.PI - 0.25, pitch: -0.02 },
  { id: 'sadra_hall', label: 'سالن جلسات صدرا', pos: [-16.0, -38.3], spawnY: -1.4, yaw: Math.PI / 2 - 0.14, pitch: -0.04 },
  { id: 'girls_yard', label: 'حیاط دبستان دخترانه', pos: [-43.5, -3.5], yaw: 0.05, pitch: 0.06 },
  { id: 'girls_passage', label: 'ورودی مدرسه دخترانه', pos: [-23.6, -25.85], yaw: Math.PI / 2, pitch: 0.02 },
  { id: 'buffet', label: 'بوفه و کانکس‌ها', pos: [7.6, 14.8], yaw: Math.PI + 0.12, pitch: 0.02 },
  { id: 'tech', label: 'سرویس بهداشتی و پینگ‌پنگ', pos: [16.8, 15.6], yaw: Math.PI - 0.35, pitch: 0.04 },
  { id: 'highschool', label: 'ورودی متوسطه دوم', pos: [24.2, -9.2], yaw: -0.05, pitch: 0.07 },
  { id: 'basketball', label: 'زمین بسکتبال', pos: [12.0, 9.8], yaw: 0.0, pitch: 0.04 },
  { id: 'futsal', label: 'زمین فوتبال', pos: [-16.7, 1.0], yaw: 0.05, pitch: 0.03 },
  { id: 'mosque', label: 'نمازخانه و ورودی', pos: [-13.8, 17.5], yaw: 1.57, pitch: 0.12 },
  { id: 'basement', label: 'ورودی حوزه مرکزی', pos: [-14.8, -25.55], yaw: -Math.PI / 2, pitch: -0.06 },
];
