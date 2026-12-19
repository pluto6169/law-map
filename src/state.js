// Shared mutable state for all modules
export const S = {
  mode: 'overview', // overview | walk
  activeFloor: 0,
  showLabels: true,
  showCeilings: true,
  showFacade: true,
  dayMode: true,
  selectedRoom: null,
  activeLightbox: null,
  yaw: 0, pitch: 0,
  keys: {},
  roomEntries: [],
  colliders: [],
  pickables: [],
  labelSprites: [],
  fanBlades: [],
  floorGroups: [],
  photoGroups: [],
  camAnim: null,
  dragStart: null,
  lastPtr: {x:0,y:0},
  // wayfinding/tour/fps
  pathLine: null, pathDots: [], pathAnimOn:false, pathGoal:null,
  tourActive:false, tourIndex:0, tourTimer:null, tourPaused:false,
  fpsMode:false, pointerLocked:false,
  blueprintMode:false, savedView:null,
  nearHotspot:null,
  hotspotMarkers:[],
  // three objects (set by core)
  scene:null, camera:null, renderer:null, controls:null, composer:null,
  ssaoPass:null, bloomPass:null, fxaaPass:null, useComposer:false,
  sunLight:null, hemi:null, corridorLights:[], pillarLights:[],
  clock:null,
  // constants
  WALL_H1:4.2, WALL_H2:4.2, FLOOR_H:5.0, T:0.22, DOOR_W:1.2, DOOR_H:2.25,
};
S.MID_Y = S.WALL_H1;
export const WALK = { eye: 1.68, speed: 2.4, sprint: 4.4, radius: 0.34, stepH: 0.35, bob: 0, dist: 0 };
