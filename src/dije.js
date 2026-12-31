import * as THREE from 'three';

// Silueta calcada de su collar: un corazon con un mordisco redondo y tres agujeritos.
export function siluetaDije(agujeros = true) {
  const X = (x) => (x - 268) / 100, Y = (y) => (348 - y) / 100, s = new THREE.Shape();
  s.moveTo(X(285), Y(245));
  s.bezierCurveTo(X(306), Y(262), X(326), Y(292), X(321), Y(330));
  s.bezierCurveTo(X(345), Y(338), X(361), Y(364), X(356), Y(393));
  s.bezierCurveTo(X(351), Y(426), X(334), Y(449), X(307), Y(450));
  s.bezierCurveTo(X(264), Y(448), X(180), Y(420), X(180), Y(382));
  s.bezierCurveTo(X(180), Y(362), X(192), Y(350), X(206), Y(349));
  s.absarc(X(246), Y(335), 0.42, Math.PI * 1.11, Math.PI * 2.36, false);
  s.bezierCurveTo(X(250), Y(293), X(238), Y(296), X(227), Y(302));
  s.bezierCurveTo(X(215), Y(290), X(234), Y(256), X(285), Y(245));
  if (agujeros) for (const [x, y, r] of [[246, 272, 0.055], [269, 266, 0.055], [289, 281, 0.055]]) { const h = new THREE.Path(); h.absarc(X(x), Y(y), r, 0, 6.283, true); s.holes.push(h); }
  return s;
}
export function crearDije(material, { fondo = 0.16, bisel = 0.045 } = {}) {
  const g = new THREE.ExtrudeGeometry(siluetaDije(), { depth: fondo, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.7, bevelSegments: 5, curveSegments: 28 });
  g.translate(0, 0, -fondo / 2);
  return new THREE.Mesh(g, material);
}
export function crearColgante(material) {
  const grupo = new THREE.Group();
  const dije = crearDije(material); grupo.add(dije);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 10, 28), material); aro.position.set(0.17, 1.13, 0); aro.rotation.y = 0.7; aro.scale.y = 1.4; grupo.add(aro);
  const N = 90, cadena = new THREE.InstancedMesh(new THREE.TorusGeometry(0.075, 0.02, 6, 14), material, N), o = new THREE.Object3D();
  for (let i = 0; i < N; i++) { o.position.set(0.17, 1.38 + i * 0.14, 0); o.rotation.set(0, i % 2 ? Math.PI / 2 : 0, 0); o.scale.set(1, 1.35, 1); o.updateMatrix(); cadena.setMatrixAt(i, o.matrix); }
  cadena.frustumCulled = false; grupo.add(cadena);
  return grupo;
}
