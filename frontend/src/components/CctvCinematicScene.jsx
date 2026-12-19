import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const NIGHT = 0x0b1220;

function mat(color, extras = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, ...extras });
}

function makeBulletCamera() {
  const group = new THREE.Group();
  const metal = mat(0x2a2d34, { metalness: 0.7, roughness: 0.28 });
  const shell = mat(0xf7f4ee, { roughness: 0.38 });
  const dark = mat(0x14161c, { metalness: 0.45, roughness: 0.3 });

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 12), metal);
  arm.rotation.z = Math.PI / 2;
  arm.position.x = 0.12;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.48, 22), shell);
  body.rotation.z = Math.PI / 2;
  body.position.x = 0.46;
  body.castShadow = true;

  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.1, 22), dark);
  hood.rotation.z = Math.PI / 2;
  hood.position.x = 0.72;

  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.075, 24),
    mat(0x071018, { metalness: 0.95, roughness: 0.06, emissive: 0x1d4f78, emissiveIntensity: 0.9 }),
  );
  lens.rotation.y = Math.PI / 2;
  lens.position.x = 0.775;

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 12),
    mat(0xfe7200, { emissive: 0xfe7200, emissiveIntensity: 3, roughness: 0.3 }),
  );
  led.position.set(0.5, 0.12, 0);

  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 3.2, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xb7dcff,
      transparent: true,
      opacity: 0.035,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.rotation.z = -Math.PI / 2;
  beam.position.x = 2.35;

  group.add(arm, body, hood, lens, led, beam);
  group.userData.led = led;
  group.userData.beam = beam;
  return group;
}

function makeWindow(width, height) {
  const group = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.08), mat(0x3a291f, { roughness: 0.55 }));
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xffc56a }),
  );
  glass.position.z = 0.03;
  group.add(frame, glass);
  return group;
}

function makeGableRoof() {
  const shape = new THREE.Shape();
  shape.moveTo(-3.55, 0);
  shape.lineTo(3.55, 0);
  shape.lineTo(0, 1.75);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 5.7, bevelEnabled: false });
  geometry.translate(0, 0, -2.85);
  geometry.computeVertexNormals();
  const roof = new THREE.Mesh(geometry, mat(0x3c2d27, { roughness: 0.58 }));
  roof.position.y = 3.5;
  roof.castShadow = true;
  roof.receiveShadow = true;
  return roof;
}

function makeTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.3, 8), mat(0x3b2a20, { roughness: 0.95 }));
  trunk.position.y = 0.65;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 14), mat(0x1d3a28, { roughness: 0.9 }));
  crown.position.y = 1.6;
  crown.scale.set(1, 1.2, 1);
  crown.castShadow = true;
  tree.add(trunk, crown);
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  return tree;
}

function buildWorld(scene) {
  scene.add(new THREE.HemisphereLight(0xb7c8ea, 0x2a2118, 0.85));

  const moonLight = new THREE.DirectionalLight(0xd5e2ff, 1.55);
  moonLight.position.set(-10, 16, 8);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 1;
  moonLight.shadow.camera.far = 50;
  moonLight.shadow.camera.left = -18;
  moonLight.shadow.camera.right = 18;
  moonLight.shadow.camera.top = 18;
  moonLight.shadow.camera.bottom = -18;
  scene.add(moonLight);

  const fill = new THREE.DirectionalLight(0x6f8cb8, 0.35);
  fill.position.set(8, 6, 10);
  scene.add(fill);

  const porch = new THREE.PointLight(0xffc078, 28, 16, 1.6);
  porch.position.set(0.2, 2.6, 3.6);
  scene.add(porch);

  const windowGlow = new THREE.PointLight(0xffd09a, 16, 12, 1.7);
  windowGlow.position.set(-1.7, 2.3, 3.3);
  scene.add(windowGlow);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xe7eefc }),
  );
  moon.position.set(-14, 16, -10);
  scene.add(moon);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(32, 56), mat(0x1a2230, { roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const lawn = new THREE.Mesh(new THREE.CircleGeometry(10, 36), mat(0x2d4a34, { roughness: 1 }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = 0.015;
  lawn.receiveShadow = true;
  scene.add(lawn);

  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 9), mat(0x4a4742, { roughness: 0.88 }));
  path.rotation.x = -Math.PI / 2;
  path.position.set(0.1, 0.03, 7);
  path.receiveShadow = true;
  scene.add(path);

  const house = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.5, 5.3), mat(0xe4d5be, { roughness: 0.72 }));
  walls.position.y = 1.75;
  walls.castShadow = true;
  walls.receiveShadow = true;

  const roof = makeGableRoof();

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 0.55), mat(0x5a463c));
  chimney.position.set(1.5, 4.85, -0.7);
  chimney.castShadow = true;

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.08), mat(0x4a2e1c, { roughness: 0.55 }));
  door.position.set(0.15, 0.95, 2.68);

  const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.7), mat(0x6a6560));
  step.position.set(0.15, 0.08, 3.1);

  const winL = makeWindow(1.15, 1.15);
  winL.position.set(-1.75, 2.1, 2.7);
  const winR = makeWindow(1.15, 1.15);
  winR.position.set(1.9, 2.1, 2.7);
  const winSide = makeWindow(1.05, 1.05);
  winSide.rotation.y = Math.PI / 2;
  winSide.position.set(3.36, 2.05, 0.4);

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 1.1), mat(0x3a2c26));
  porchRoof.position.set(0.15, 2.15, 3.15);

  house.add(walls, roof, chimney, door, step, winL, winR, winSide, porchRoof);
  scene.add(house);

  const fenceMat = mat(0x3a3e46, { roughness: 0.55, metalness: 0.2 });
  for (let i = -7; i <= 7; i += 1) {
    if (Math.abs(i) < 1) continue;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), fenceMat);
    post.position.set(i * 0.72, 0.58, 8.8);
    post.castShadow = true;
    scene.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.06, 0.06), fenceMat);
  rail.position.set(0, 0.92, 8.8);
  scene.add(rail);

  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.2, 8), mat(0x2c3038, { metalness: 0.5 }));
  pole.position.y = 1.6;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 12),
    mat(0xffe2b0, { emissive: 0xffc56a, emissiveIntensity: 2.2 }),
  );
  head.position.y = 3.25;
  lamp.add(pole, head);
  lamp.position.set(-4.6, 0, 7.4);
  scene.add(lamp);
  const lampLight = new THREE.PointLight(0xffd08a, 14, 12, 1.8);
  lampLight.position.set(-4.6, 3.2, 7.4);
  scene.add(lampLight);

  scene.add(
    makeTree(-7.4, 0.4, 1.2),
    makeTree(7.6, -0.6, 1.05),
    makeTree(-8.2, 5.4, 0.9),
    makeTree(8.1, 5.8, 1.15),
    makeTree(-4.6, -6.2, 1.05),
  );

  const cameras = [];
  const placements = [
    { pos: [-3.2, 3.15, 2.7], rot: 0.55 },
    { pos: [3.2, 3.15, 2.7], rot: -0.7 },
    { pos: [3.35, 2.85, -1.6], rot: -Math.PI / 2 - 0.2 },
  ];
  placements.forEach(({ pos, rot }) => {
    const cam = makeBulletCamera();
    cam.position.set(...pos);
    cam.rotation.y = rot;
    cam.scale.setScalar(1.15);
    scene.add(cam);
    cameras.push(cam);
  });

  const starGeo = new THREE.BufferGeometry();
  const starCount = 700;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = 7 + Math.random() * 30;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe7eeff, size: 0.12, transparent: true, opacity: 0.9 }),
    ),
  );

  const rainCount = 900;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i += 1) {
    rainPos[i * 3] = (Math.random() - 0.5) * 28;
    rainPos[i * 3 + 1] = Math.random() * 14;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 28;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({ color: 0xc5d4ea, size: 0.045, transparent: true, opacity: 0.45 }),
  );
  scene.add(rain);

  return { cameras, rain };
}

const SHOTS = [
  { pos: [11.5, 4.2, 14.5], look: [0, 2.2, 1.5] },
  { pos: [6.5, 3.1, 13.2], look: [0.4, 2.0, 2.2] },
  { pos: [-2.5, 2.6, 12.4], look: [-2.4, 3.0, 2.6] },
  { pos: [-9.5, 4.0, 7.5], look: [-3.1, 3.1, 2.5] },
  { pos: [-8.2, 6.4, -2.5], look: [0, 2.4, 0] },
  { pos: [4.5, 5.2, -8.5], look: [2.6, 2.8, -0.4] },
  { pos: [10.8, 3.6, 2.5], look: [3.2, 3.1, 1.4] },
  { pos: [12.2, 4.6, 11.5], look: [0.5, 2.3, 1.8] },
];

function sampleShot(t, reduceMotion) {
  if (reduceMotion) return SHOTS[0];
  const cycle = 28;
  const u = (t % cycle) / cycle;
  const scaled = u * SHOTS.length;
  const i = Math.floor(scaled) % SHOTS.length;
  const next = SHOTS[(i + 1) % SHOTS.length];
  const f = scaled - Math.floor(scaled);
  const ease = f * f * (3 - 2 * f);
  const a = SHOTS[i];
  const mix = (from, to) => from.map((v, idx) => v + (to[idx] - v) * ease);
  return { pos: mix(a.pos, next.pos), look: mix(a.look, next.look) };
}

export default function CctvCinematicScene() {
  const mountRef = useRef(null);
  const [clock, setClock] = useState('');

  useEffect(() => {
    const tickClock = () => {
      const now = new Date();
      setClock(
        now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      );
    };
    tickClock();
    const id = setInterval(tickClock, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(NIGHT);
    scene.fog = new THREE.FogExp2(0x10182a, 0.018);

    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 140);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.35 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const { cameras, rain } = buildWorld(scene);
    const look = new THREE.Vector3();
    const desired = new THREE.Vector3();
    const clock = new THREE.Clock();
    const pointer = { x: 0, y: 0 };
    let frame = 0;

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      camera.aspect = w / h;
      camera.fov = w < 700 ? 58 : 46;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const onPointer = (e) => {
      const rect = mount.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      const shot = sampleShot(t, reduceMotion);

      cameras.forEach((cam, i) => {
        const base = cam.userData.baseYaw ?? cam.rotation.y;
        cam.userData.baseYaw = base;
        cam.rotation.y = base + Math.sin(t * 0.55 + i * 1.3) * 0.38;
        cam.userData.led.material.emissiveIntensity = 2.2 + Math.sin(t * 3.2 + i) * 0.8;
        cam.userData.beam.material.opacity = 0.02 + (Math.sin(t * 1.4 + i) + 1) * 0.012;
      });

      if (!reduceMotion) {
        const positions = rain.geometry.attributes.position.array;
        for (let i = 0; i < positions.length; i += 3) {
          positions[i + 1] -= 0.12;
          if (positions[i + 1] < 0) positions[i + 1] = 14;
        }
        rain.geometry.attributes.position.needsUpdate = true;
      }

      desired.set(shot.pos[0] + pointer.x * 0.35, shot.pos[1] - pointer.y * 0.18, shot.pos[2]);
      camera.position.lerp(desired, reduceMotion ? 1 : 0.045);
      look.set(shot.look[0], shot.look[1], shot.look[2]);
      camera.lookAt(look);
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointer);
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <>
      <div ref={mountRef} className="absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute top-14 right-4 z-10 hidden rounded-md border border-white/15 bg-black/35 px-3 py-2 font-mono text-[10px] tracking-wider text-white/90 backdrop-blur-sm sm:block sm:top-16 sm:right-6 sm:text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
          <span>REC</span>
          <span className="text-white/50">EZVIZ H8c</span>
          <span>{clock}</span>
        </div>
        <div className="mt-1 text-white/55">CAM 01 · FRONT GATE · NIGHT</div>
      </div>
    </>
  );
}
