import * as THREE from 'three';
import type { CityTextures } from './textures';

export interface AnimatedRig {
  shieldEmblem: THREE.Group;
  scanBeam: THREE.Mesh;
  engineRingA: THREE.Mesh;
  engineRingB: THREE.Mesh;
  engineRingC: THREE.Mesh;
  engineCore: THREE.Mesh;
  autoRickshaw: THREE.Group;
  orbitParticles: THREE.Points;
  lamps: THREE.Mesh[];
}

export function buildDigitalCity(scene: THREE.Scene, textures: CityTextures): AnimatedRig {
  const matNavy = new THREE.MeshStandardMaterial({ color: 0x0b254a, roughness: 0.42, metalness: 0.65 });
  const matBlue = new THREE.MeshStandardMaterial({ color: 0x0066cc, roughness: 0.35, metalness: 0.45 });
  const matCyanGlow = new THREE.MeshStandardMaterial({
    color: 0x62cfff,
    emissive: 0x00b9f5,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });
  const matVioletGlow = new THREE.MeshStandardMaterial({
    color: 0x9681ff,
    emissive: 0x6d5ce7,
    emissiveIntensity: 1.0,
    roughness: 0.25,
    metalness: 0.2,
  });
  const matWarmBulb = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78, metalness: 0.05 });
  const matTerracotta = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72, metalness: 0.05 });
  const matTealBuilding = new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.65, metalness: 0.15 });
  const matCream = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68, metalness: 0.08 });
  const matMetal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.2 });

  // Ground plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0x0c1322, roughness: 0.92, metalness: 0.05 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);

  // Stylized Digital Street (runs from z = +18 to z = -42)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 62),
    new THREE.MeshStandardMaterial({ map: textures.road, roughness: 0.8, metalness: 0.12 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.0, -12);
  scene.add(road);

  // Sidewalks
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.1 });
  const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.22, 62), walkMat);
  leftWalk.position.set(-6.35, 0.11, -12);
  scene.add(leftWalk);
  const rightWalk = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.22, 62), walkMat);
  rightWalk.position.set(6.35, 0.11, -12);
  scene.add(rightWalk);

  // =========================================================
  // SCENE 01: THE GATEWAY ARCH (z = +9.5)
  // =========================================================
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 9.5);

  const pillarGeo = new THREE.BoxGeometry(1.15, 6.4, 1.15);
  const leftPillar = new THREE.Mesh(pillarGeo, matNavy);
  leftPillar.position.set(-4.3, 3.2, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, matNavy);
  rightPillar.position.set(4.3, 3.2, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.1, 1.35), matNavy);
  lintel.position.set(0, 6.7, 0);
  const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.18, 1.44), matCyanGlow);
  accentStrip.position.set(0, 6.22, 0);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 1.1),
    new THREE.MeshStandardMaterial({ map: textures.shopSignChai, roughness: 0.35 })
  );
  signMesh.position.set(0, 6.85, 0.72);
  gateGroup.add(leftPillar, rightPillar, lintel, accentStrip, signMesh);

  // Illuminated Shield Emblem hovering above the arch
  const shieldEmblem = new THREE.Group();
  shieldEmblem.position.set(0, 8.7, 0.2);
  const shieldOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.9, 0.24, 6), matBlue);
  shieldOuter.rotation.x = Math.PI / 2;
  const shieldCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), matCyanGlow);
  shieldCore.position.z = 0.22;
  shieldEmblem.add(shieldOuter, shieldCore);
  gateGroup.add(shieldEmblem);
  scene.add(gateGroup);

  // =========================================================
  // SCENE 02: INDIAN GULLY STREET — Buildings, Tea Stall, Auto-Rickshaw
  // =========================================================
  const buildingConfigs = [
    { x: -7.5, z: 2, w: 4.4, h: 7.2, d: 5.5, mat: matTealBuilding },
    { x: -7.7, z: -5.2, w: 4.8, h: 9.4, d: 5.8, mat: matTerracotta },
    { x: -7.6, z: -13.0, w: 4.6, h: 8.1, d: 6.2, mat: matNavy },
    { x: 7.6, z: 1.5, w: 4.6, h: 8.6, d: 5.6, mat: matNavy },
    { x: 7.7, z: -6.0, w: 4.5, h: 6.8, d: 5.2, mat: matTerracotta },
    { x: 7.6, z: -13.5, w: 4.8, h: 10.2, d: 6.0, mat: matTealBuilding },
  ];

  const facadeMat = new THREE.MeshStandardMaterial({ map: textures.windowFacade, roughness: 0.45, metalness: 0.2 });
  for (const cfg of buildingConfigs) {
    const bGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), cfg.mat);
    body.position.y = cfg.h / 2 + 0.22;
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.3, 0.32, cfg.d + 0.3), matDark);
    roofTrim.position.y = cfg.h + 0.38;
    const facade = new THREE.Mesh(new THREE.PlaneGeometry(cfg.d * 0.72, cfg.h * 0.65), facadeMat);
    facade.position.set(cfg.x < 0 ? cfg.w / 2 + 0.03 : -cfg.w / 2 - 0.03, cfg.h * 0.56, 0);
    facade.rotation.y = cfg.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    bGroup.add(body, roofTrim, facade);
    bGroup.position.set(cfg.x, 0, cfg.z);
    scene.add(bGroup);
  }

  // Tea Stall (Left sidewalk, z = 2.0)
  const teaStall = new THREE.Group();
  teaStall.position.set(-4.6, 0.22, 1.5);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 3.0), matWood);
  counter.position.y = 0.52;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 3.4), matTerracotta);
  canopy.position.set(0.15, 2.55, 0);
  canopy.rotation.z = -0.14;
  const teaBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.65),
    new THREE.MeshStandardMaterial({ map: textures.teaSign, roughness: 0.4 })
  );
  teaBoard.position.set(1.22, 2.65, 0);
  teaBoard.rotation.y = Math.PI / 2;
  // Kettle on counter
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.3, 12), matMetal);
  kettle.position.set(0.3, 1.2, 0.3);
  const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8);
  const p1 = new THREE.Mesh(postGeo, matMetal);
  p1.position.set(0.85, 1.25, 1.3);
  const p2 = new THREE.Mesh(postGeo, matMetal);
  p2.position.set(0.85, 1.25, -1.3);
  teaStall.add(counter, canopy, teaBoard, kettle, p1, p2);
  scene.add(teaStall);

  // Kirana Store Awning & Sign (Right sidewalk, z = 0.8)
  const kiranaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.88),
    new THREE.MeshStandardMaterial({ map: textures.shopSignKirana, roughness: 0.35 })
  );
  kiranaSign.position.set(5.26, 3.25, 1.2);
  kiranaSign.rotation.y = -Math.PI / 2;
  scene.add(kiranaSign);

  // Classic Yellow/Green Auto-Rickshaw (composite group moving gently down the street)
  const autoRickshaw = new THREE.Group();
  autoRickshaw.position.set(-1.35, 0.0, 2.5);
  const matAutoGreen = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.45, metalness: 0.25 });
  const matAutoYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.2 });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.72, 2.2), matAutoGreen);
  chassis.position.y = 0.56;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.88, 1.65), matAutoYellow);
  cab.position.set(0, 1.32, -0.15);
  const windshield = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.58),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.75 })
  );
  windshield.position.set(0, 1.36, 0.69);
  const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16), matWarmBulb);
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, 0.65, 1.12);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wFront = new THREE.Mesh(wheelGeo, matDark);
  wFront.position.set(0, 0.28, 0.92);
  const wBL = new THREE.Mesh(wheelGeo, matDark);
  wBL.position.set(-0.7, 0.28, -0.78);
  const wBR = new THREE.Mesh(wheelGeo, matDark);
  wBR.position.set(0.7, 0.28, -0.78);
  autoRickshaw.add(chassis, cab, windshield, headlamp, wFront, wBL, wBR);
  autoRickshaw.rotation.y = Math.PI; // Facing into the gully toward the future
  scene.add(autoRickshaw);

  // Streetlamps along both sidewalks
  const lamps: THREE.Mesh[] = [];
  for (let z = 6; z >= -18; z -= 6) {
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.3, 8), matMetal);
      pole.position.set(side * 3.85, 2.35, z);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), matMetal);
      arm.position.set(side * 3.45, 4.45, z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), matWarmBulb);
      bulb.position.set(side * 3.05, 4.35, z);
      scene.add(pole, arm, bulb);
      lamps.push(bulb);
    }
  }

  // Stylized Trees via InstancedMesh (lightweight draw calls)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 });
  const treeCoords = [
    [-4.9, 7.2],
    [4.9, 7.2],
    [-4.9, -9.2],
    [4.9, -9.2],
    [-6.2, -19.5],
    [6.2, -19.5],
  ];
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 8), trunkMat, treeCoords.length);
  const leafInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.05, 0), leafMat, treeCoords.length);
  const dummy = new THREE.Object3D();
  treeCoords.forEach(([x, z], i) => {
    dummy.position.set(x, 1.1, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 2.65, z);
    dummy.scale.set(1.05, 1.18, 1.05);
    dummy.updateMatrix();
    leafInst.setMatrixAt(i, dummy.matrix);
  });
  scene.add(trunkInst, leafInst);

  // =========================================================
  // SCENE 03: MERCHANT QR SAFETY COUNTER (z = -12.0)
  // =========================================================
  const qrStation = new THREE.Group();
  qrStation.position.set(1.9, 0.0, -12.0);
  const qrDesk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 1.1), matNavy);
  qrDesk.position.y = 0.58;
  const qrBoardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.35, 0.14), matMetal);
  qrBoardFrame.position.set(0, 2.25, 0);
  const qrPoster = new THREE.Mesh(
    new THREE.PlaneGeometry(1.68, 2.12),
    new THREE.MeshStandardMaterial({ map: textures.posterQr, roughness: 0.35 })
  );
  qrPoster.position.set(0, 2.25, 0.09);
  const scanBeam = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.06, 0.22),
    matCyanGlow
  );
  scanBeam.position.set(0, 2.2, 0.14);
  qrStation.add(qrDesk, qrBoardFrame, qrPoster, scanBeam);
  scene.add(qrStation);

  // =========================================================
  // SCENE 04: THE INTELLIGENCE ENGINE (z = -25.0)
  // =========================================================
  const engineGroup = new THREE.Group();
  engineGroup.position.set(0, 3.6, -25.0);

  const ringGeoA = new THREE.TorusGeometry(2.9, 0.09, 14, 64);
  const engineRingA = new THREE.Mesh(ringGeoA, matMetal);
  const ringGeoB = new THREE.TorusGeometry(2.25, 0.07, 14, 64);
  const engineRingB = new THREE.Mesh(ringGeoB, matCyanGlow);
  engineRingB.rotation.x = Math.PI / 3;
  const ringGeoC = new THREE.TorusGeometry(1.65, 0.06, 14, 64);
  const engineRingC = new THREE.Mesh(ringGeoC, matVioletGlow);
  engineRingC.rotation.y = Math.PI / 3;

  const engineCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.95, 1),
    new THREE.MeshStandardMaterial({
      color: 0x62cfff,
      emissive: 0x0052a3,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.6,
    })
  );
  // Subtle pedestal beneath engine
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 0.45, 24), matCream);
  pedestal.position.y = -3.38;
  engineGroup.add(engineRingA, engineRingB, engineRingC, engineCore, pedestal);

  // Orbiting data particles (lightweight Points)
  const particleCount = 180;
  const pPositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const theta = (i / particleCount) * Math.PI * 2;
    const radius = 3.2 + (i % 7) * 0.42;
    pPositions[i * 3] = Math.cos(theta) * radius;
    pPositions[i * 3 + 1] = ((i % 11) - 5) * 0.48;
    pPositions[i * 3 + 2] = Math.sin(theta) * radius;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pMat = new THREE.PointsMaterial({ color: 0x62cfff, size: 0.12, transparent: true, opacity: 0.85 });
  const orbitParticles = new THREE.Points(pGeo, pMat);
  engineGroup.add(orbitParticles);
  scene.add(engineGroup);

  return {
    shieldEmblem,
    scanBeam,
    engineRingA,
    engineRingB,
    engineRingC,
    engineCore,
    autoRickshaw,
    orbitParticles,
    lamps,
  };
}
