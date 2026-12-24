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
  minX: -63.8,
  maxX: 30.6,
  minZ: -42.3,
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
  { id: 'girls_west_wall', minX: -65.0, maxX: -64.4, minY: 0, maxY: 3.4, minZ: -27.1, maxZ: 19.5, category: 'wall' },
  { id: 'girls_south_annex', minX: -65.0, maxX: -42.0, minY: 0, maxY: 7.2, minZ: 19.5, maxZ: 25.6, category: 'building' },
  { id: 'girls_south_gate', minX: -42.0, maxX: -39.2, minY: 0, maxY: 3.4, minZ: 21.2, maxZ: 21.8, category: 'wall' },
  { id: 'girls_south_perimeter', minX: -39.2, maxX: -27.4, minY: 0, maxY: 3.2, minZ: 25.6, maxZ: 26.2, category: 'wall' },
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
];

/**
 * Solid AABB colliders keeping the player out of buildings, walls, kiosks, interior fixtures, and props.
 */
export const CAMPUS_COLLIDERS: AABBCollider[] = [
  // Primary Buildings (Main Building split cleanly around the open 1.90m center doorway X: -2.45..-0.55!)
  { id: 'main_building_west', minX: -10.5, maxX: -5.8, minZ: -28.2, maxZ: -20.6 },
  { id: 'main_building_east', minX: 2.8, maxX: 20.5, minZ: -28.2, maxZ: -20.6 },
  { id: 'main_portal_pier_w', minX: -5.8, maxX: -2.45, minZ: -21.02, maxZ: -20.55 },
  { id: 'main_portal_pier_e', minX: -0.55, maxX: 2.8, minZ: -21.02, maxZ: -20.55 },

  // Interior Lobby & Side Corridor Perimeter Walls
  { id: 'lobby_wall_w_mid', minX: -6.2, maxX: -5.8, minZ: -33.6, maxZ: -28.2 },
  { id: 'lobby_wall_w_north', minX: -6.2, maxX: -5.8, minZ: -43.0, maxZ: -36.4 },
  { id: 'west_corr_north', minX: -10.5, maxX: -5.8, minZ: -37.0, maxZ: -36.4 },
  { id: 'west_corr_south', minX: -10.5, maxX: -5.8, minZ: -33.6, maxZ: -33.0 },
  { id: 'west_corr_end', minX: -10.5, maxX: -9.9, minZ: -36.4, maxZ: -33.6 },
  { id: 'lobby_wall_e_south_of_av', minX: 2.8, maxX: 3.2, minZ: -34.7, maxZ: -30.5 },
  { id: 'lobby_wall_e_north_of_av', minX: 2.8, maxX: 3.2, minZ: -43.0, maxZ: -36.5 },
  { id: 'east_corr_north', minX: 2.8, maxX: 10.4, minZ: -30.7, maxZ: -30.5 },
  { id: 'east_corr_south', minX: 2.8, maxX: 10.4, minZ: -28.3, maxZ: -28.0 },
  { id: 'east_corr_end', minX: 9.8, maxX: 10.4, minZ: -30.5, maxZ: -28.3 },
  { id: 'lobby_wall_north', minX: -6.2, maxX: 3.2, minZ: -43.0, maxZ: -42.45 },

  // Grand Stairwell Completely Blocked (Player Cannot Climb Up or Fall Down North Stairs)
  { id: 'grand_stairs_blocked', minX: -5.8, maxX: 2.8, minZ: -42.6, maxZ: -37.15 },

  // Expanded Avicenna Hall Interior Perimeter Walls & Left/Right Seat Banks (Center Aisle Z: -36.60..-34.60 stays clear!)
  { id: 'avicenna_wall_north', minX: 3.2, maxX: 30.2, minZ: -40.7, maxZ: -40.42 },
  { id: 'avicenna_wall_south', minX: 3.2, maxX: 30.2, minZ: -30.98, maxZ: -30.7 },
  { id: 'avicenna_wall_east', minX: 29.75, maxX: 30.2, minZ: -40.7, maxZ: -30.7 },
  { id: 'avicenna_seats_north', minX: 5.22, maxX: 23.08, minZ: -40.42, maxZ: -36.62 },
  { id: 'avicenna_seats_south', minX: 5.22, maxX: 23.08, minZ: -34.58, maxZ: -30.98 },
  { id: 'avicenna_stage_curtains_n', minX: 25.75, maxX: 29.8, minZ: -40.42, maxZ: -38.95 },
  { id: 'avicenna_stage_curtains_s', minX: 25.75, maxX: 29.8, minZ: -32.25, maxZ: -30.98 },

  // Interior Lobby Furniture & Fixtures (Vitrines, Reading Station, Reception Desk)
  { id: 'lobby_vitrines_west', minX: -5.8, maxX: -5.08, minZ: -29.2, maxZ: -21.05 },
  { id: 'lobby_reception_east', minX: 1.92, maxX: 2.8, minZ: -24.0, maxZ: -21.05 },

  { id: 'nw_wing', minX: -27.4, maxX: -10.5, minZ: -33.5, maxZ: -27.1 },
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
  { id: 'ivy_north_fence', minX: -26.8, maxX: -16.2, minZ: -24.1, maxZ: -22.0 },
  { id: 'east_wall', minX: 31.1, maxX: 31.7, minZ: -18.8, maxZ: 25.6 },
  { id: 'south_wall', minX: -23.8, maxX: 31.7, minZ: 25.6, maxZ: 26.2 },

  // Main Entrance Planter, LED Column, Canopy Seating, Right Awning Posts & Basement Citrus Planter
  { id: 'main_planter', minX: -4.1, maxX: 1.1, minZ: -15.9, maxZ: -13.3 },
  { id: 'led_column', minX: -6.65, maxX: -5.75, minZ: -15.25, maxZ: -14.35 },
  { id: 'canopy_seating', minX: -10.3, maxX: -4.45, minZ: -20.6, maxZ: -18.45 },
  { id: 'right_awning_post_w', minX: 4.58, maxX: 4.86, minZ: -18.99, maxZ: -18.71 },
  { id: 'right_awning_post_e', minX: 6.74, maxX: 7.02, minZ: -18.99, maxZ: -18.71 },
  { id: 'citrus_planter', minX: -13.15, maxX: -10.55, minZ: -24.0, maxZ: -19.2 },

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
  { id: 'tree_east_autumn_1', minX: 29.68, maxX: 31.1, minZ: -13.22, maxZ: -12.38 },
  { id: 'tree_east_autumn_2', minX: 29.68, maxX: 31.1, minZ: -8.62, maxZ: -7.78 },
  { id: 'tree_east_autumn_3', minX: 29.68, maxX: 31.1, minZ: -4.02, maxZ: -3.18 },
  { id: 'tree_east_autumn_4', minX: 29.68, maxX: 31.1, minZ: 0.38, maxZ: 1.22 },
  { id: 'tree_east_autumn_5', minX: 29.68, maxX: 31.1, minZ: 4.78, maxZ: 5.62 },
  { id: 'tree_south_autumn_1', minX: -18.5, maxX: -17.7, minZ: 21.4, maxZ: 22.2 },
  { id: 'tree_south_autumn_2', minX: -14.2, maxX: -13.4, minZ: 21.7, maxZ: 22.5 },
  { id: 'tree_south_autumn_3', minX: -6.9, maxX: -6.1, minZ: 21.7, maxZ: 22.5 },
  { id: 'tree_south_autumn_4', minX: -1.2, maxX: -0.4, minZ: 21.7, maxZ: 22.5 },

  // Sports Equipment, Mini-Tennis Net, Centered Volleyball Posts, Flagpoles & Ping-Pong Tables
  { id: 'futsal_goal_north', minX: -18.3, maxX: -15.1, minZ: -17.9, maxZ: -16.5 },
  { id: 'futsal_goal_south', minX: -18.3, maxX: -15.1, minZ: 14.1, maxZ: 15.5 },
  { id: 'bball_hoop_north', minX: 11.1, maxX: 12.9, minZ: -15.5, maxZ: -14.6 },
  { id: 'bball_hoop_south', minX: 11.1, maxX: 12.9, minZ: 14.6, maxZ: 15.5 },
  { id: 'east_mini_tennis_net', minX: 23.15, maxX: 27.25, minZ: -0.18, maxZ: 0.18 },
  { id: 'pingpong_north', minX: 17.2, maxX: 20.0, minZ: 16.55, maxZ: 18.25 },
  { id: 'pingpong_south', minX: 17.2, maxX: 20.0, minZ: 19.15, maxZ: 20.85 },
  { id: 'hs_flagpole_w', minX: 21.84, maxX: 22.16, minZ: -16.41, maxZ: -16.09 },
  { id: 'hs_flagpole_e', minX: 25.29, maxX: 25.61, minZ: -16.41, maxZ: -16.09 },

  // High School Curb Planter Zone (east of HS stairs)
  { id: 'hs_curb_trees', minX: 26.2, maxX: 30.8, minZ: -18.7, maxZ: -17.1 },

  // Girls' Elementary School Buildings, Perimeter Walls, Planters, Fences, Columns & Aligned Sports Props
  { id: 'girls_main_building', minX: -65.0, maxX: -27.4, minZ: -33.5, maxZ: -27.1 },
  { id: 'girls_planter_ne', minX: -37.25, maxX: -30.15, minZ: -27.1, maxZ: -26.28 },
  { id: 'girls_planter_nw', minX: -63.85, maxX: -50.15, minZ: -27.1, maxZ: -26.28 },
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
  { id: 'girls_west_wall', minX: -65.0, maxX: -64.4, minZ: -27.1, maxZ: 19.5 },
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

  // 50-Project Exhibition Booth Rows & Overhead School Archway Pillars
  ...EXHIBITION_ROW_COLLIDERS,
];

/**
 * 15 carefully framed, unobstructed viewpoints (Boys' & Girls' Exhibitions + Campus + Interior + Avicenna Hall).
 */
export const VIEWPOINTS: ViewpointConfig[] = [
  { id: 'center', label: 'حیاط مرکزی و نمایشگاه', pos: [-3.0, 17.5], yaw: 0.0, pitch: 0.04 },
  { id: 'boys_expo', label: 'غرفه‌های دبیرستان پسرانه', pos: [-3.0, -3.2], yaw: 0.0, pitch: 0.03 },
  { id: 'girls_expo', label: 'غرفه‌های مدرسه دخترانه', pos: [-42.4, -4.5], yaw: 0.0, pitch: 0.03 },
  { id: 'lobby', label: 'سالن ورودی (داخل)', pos: [-1.5, -21.2], yaw: 0.0, pitch: -0.02 },
  { id: 'avicenna', label: 'دم در سالن ابن سینا', pos: [-0.8, -35.6], yaw: -Math.PI / 2 + 0.05, pitch: 0.0 },
  { id: 'avicenna_inside', label: 'داخل سالن ابن سینا', pos: [4.6, -35.6], yaw: -Math.PI / 2, pitch: -0.04 },
  { id: 'girls_yard', label: 'حیاط دبستان دخترانه', pos: [-43.5, -3.5], yaw: 0.05, pitch: 0.06 },
  { id: 'girls_passage', label: 'ورودی مدرسه دخترانه', pos: [-23.6, -25.85], yaw: Math.PI / 2, pitch: 0.02 },
  { id: 'buffet', label: 'بوفه و کانکس‌ها', pos: [7.6, 14.8], yaw: Math.PI + 0.12, pitch: 0.02 },
  { id: 'tech', label: 'فناوری و پینگ‌پنگ', pos: [12.8, 18.6], yaw: -Math.PI / 2, pitch: 0.05 },
  { id: 'highschool', label: 'ورودی متوسطه دوم', pos: [24.2, -9.2], yaw: -0.05, pitch: 0.07 },
  { id: 'basketball', label: 'زمین بسکتبال', pos: [12.0, 9.8], yaw: 0.0, pitch: 0.04 },
  { id: 'futsal', label: 'زمین فوتبال', pos: [-16.7, 1.0], yaw: 0.05, pitch: 0.03 },
  { id: 'mosque', label: 'نمازخانه و ورودی', pos: [-13.8, 17.5], yaw: 1.57, pitch: 0.12 },
  { id: 'basement', label: 'زیرزمین و پشتی', pos: [-14.4, -18.8], yaw: 0.06, pitch: 0.04 },
];
