import * as THREE from 'three';
import type { SchoolTextures } from './textures';

export interface SchoolMaterials {
  brick: THREE.MeshStandardMaterial;
  fascia: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  stoneCurb: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  tileDado: THREE.MeshStandardMaterial;
  whiteMetal: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  orangePad: THREE.MeshStandardMaterial;
  redPipe: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
  ivyWall: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  mosqueTile: THREE.MeshStandardMaterial;
  acFront: THREE.MeshStandardMaterial;
  acSide: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  netWhite: THREE.MeshBasicMaterial;
  netDark: THREE.MeshBasicMaterial;
  all: THREE.Material[];
}

export function createSchoolMaterials(T: SchoolTextures): SchoolMaterials {
  const all: THREE.Material[] = [];
  const track = <M extends THREE.Material>(m: M): M => {
    all.push(m);
    return m;
  };

  return {
    brick: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.brick,
        bumpMap: T.brickBump,
        bumpScale: 0.035,
        roughness: 0.86,
        metalness: 0.0,
      })
    ),
    fascia: track(
      new THREE.MeshStandardMaterial({
        color: 0xd9c296,
        roughness: 0.78,
        metalness: 0.02,
      })
    ),
    concrete: track(
      new THREE.MeshStandardMaterial({
        color: 0xcfcac1,
        roughness: 0.88,
        metalness: 0.0,
      })
    ),
    stoneCurb: track(
      new THREE.MeshStandardMaterial({
        color: 0xc3bdb3,
        bumpMap: T.stoneBump,
        bumpScale: 0.02,
        roughness: 0.78,
        metalness: 0.02,
      })
    ),
    plaster: track(
      new THREE.MeshStandardMaterial({
        color: 0xd4c8b9,
        roughness: 0.85,
        metalness: 0.0,
      })
    ),
    tileDado: track(
      new THREE.MeshStandardMaterial({
        color: 0x6e645b,
        roughness: 0.48,
        metalness: 0.06,
      })
    ),
    whiteMetal: track(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.32,
        metalness: 0.42,
      })
    ),
    darkMetal: track(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.42,
        metalness: 0.48,
      })
    ),
    orangePad: track(
      new THREE.MeshStandardMaterial({
        color: 0xdf4c1a,
        roughness: 0.58,
        metalness: 0.04,
      })
    ),
    redPipe: track(
      new THREE.MeshStandardMaterial({
        color: 0xb9222b,
        roughness: 0.48,
        metalness: 0.14,
      })
    ),
    gold: track(
      new THREE.MeshStandardMaterial({
        color: 0xe9ae1c,
        roughness: 0.22,
        metalness: 0.86,
      })
    ),
    chrome: track(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.18,
        metalness: 0.88,
      })
    ),
    windowGlass: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.windowGlass,
        roughness: 0.16,
        metalness: 0.35,
      })
    ),
    ivyWall: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.ivyWall,
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    soil: track(
      new THREE.MeshStandardMaterial({
        color: 0x453a2a,
        roughness: 0.96,
        metalness: 0.0,
      })
    ),
    mosqueTile: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.mosqueTile,
        roughness: 0.32,
        metalness: 0.18,
      })
    ),
    acFront: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.acFront,
        roughness: 0.46,
        metalness: 0.15,
      })
    ),
    acSide: track(
      new THREE.MeshStandardMaterial({
        color: 0xe5e9ee,
        roughness: 0.46,
        metalness: 0.18,
      })
    ),
    bark: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: T.bark,
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    contactShadow: track(
      new THREE.MeshBasicMaterial({
        map: T.contactShadow,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    ),
    netWhite: track(
      new THREE.MeshBasicMaterial({
        map: T.netMesh,
        transparent: true,
        alphaTest: 0.14,
        side: THREE.DoubleSide,
      })
    ),
    netDark: track(
      new THREE.MeshBasicMaterial({
        map: T.netMesh,
        color: 0x1e293b,
        transparent: true,
        alphaTest: 0.12,
        side: THREE.DoubleSide,
      })
    ),
    all,
  };
}
