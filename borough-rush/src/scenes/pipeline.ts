import { BoxGeometry, Color, InstancedMesh, Matrix4, Mesh, MeshPhysicalNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, SphereGeometry } from 'three/webgpu';
import { mx_noise_float, positionWorld, smoothstep, vec3 } from 'three/tsl';
import { makeRng } from '@/core/rng';
import type { SceneFactory } from './index';

/** Renderer check: wet street, lit towers, glossy paint, N views. */
const scene: SceneFactory = async (app, p) => {
  const views = app.setViews(p.num('players', 1));
  const road = new MeshStandardNodeMaterial({ color: 0x15171a });
  road.roughnessNode = smoothstep(-0.2, 0.35, mx_noise_float(positionWorld.xz.mul(0.18))).mul(0.6).add(0.06);
  const ground = new Mesh(new PlaneGeometry(800, 800).rotateX(-Math.PI / 2), road);
  ground.receiveShadow = true;
  app.scene.add(ground);
  const rng = makeRng(7);
  const wall = new MeshStandardNodeMaterial({ roughness: 0.75 });
  const cell = positionWorld.mul(vec3(0.33, 0.28, 0.33)).fract().sub(0.5).abs();
  const lit = mx_noise_float(positionWorld.mul(vec3(0.33, 0.28, 0.33)).floor().mul(7.7)).step(0.15).oneMinus();
  wall.colorNode = vec3(0.23, 0.2, 0.18);
  wall.emissiveNode = vec3(1, 0.66, 0.34).mul(cell.x.max(cell.z).step(0.3)).mul(cell.y.step(0.32)).mul(lit).mul(1.6);
  const boxes = new InstancedMesh(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), wall, 60);
  const m = new Matrix4();
  for (let i = 0; i < 60; i++) {
    const side = i % 2 ? 1 : -1;
    m.makeScale(26, 40 + rng() * 160, 26).setPosition(side * 28, 0, 40 - Math.floor(i / 2) * 30);
    boxes.setMatrixAt(i, m);
  }
  boxes.castShadow = boxes.receiveShadow = true; boxes.frustumCulled = false;
  app.scene.add(boxes);
  for (let i = 0; i < 5; i++) {
    const paint = new MeshPhysicalNodeMaterial({ color: new Color().setHSL(i / 5, 0.9, 0.45), metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 });
    const s = new Mesh(new SphereGeometry(1.2, 48, 32), paint);
    s.position.set(-6 + i * 3, 1.3, -14 - i * 5); s.castShadow = true;
    app.scene.add(s);
  }
  app.onFrame = () => views.forEach((v, i) => {
    v.camera.position.set(-3 + i * 2, 2.4 + i, 4 + i * 3); v.camera.lookAt(0, 6, -60); v.camera.updateMatrixWorld();
    v.focus.set(0, 0, -30);
  });
};
export default scene;
