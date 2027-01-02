// مؤثرات الأجهزة القوية: ظلال التلامس في الأركان (من عمق الصورة) + توهج الأنوار
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const AO = `
uniform sampler2D tDepth; uniform mat4 proj, invProj; uniform vec2 size; varying vec2 vUv;
vec3 at(vec2 uv){ vec4 p = invProj * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2. - 1., 1.); return p.xyz / p.w; }
void main(){
  if (texture2D(tDepth, vUv).r > .9999) { gl_FragColor = vec4(1.); return; }
  vec3 p = at(vUv);
  // العمودي من أقرب جار في كل اتجاه علشان الحواف متبوظش
  vec3 r = at(vUv + vec2(size.x, 0.)) - p, l = p - at(vUv - vec2(size.x, 0.)), u = at(vUv + vec2(0., size.y)) - p, d = p - at(vUv - vec2(0., size.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  const float R = .42;
  float radius = R * .5 * proj[1][1] / -p.z, aspect = size.x / size.y, occ = 0.;
  float spin = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
  for (int i = 0; i < 20; i++) {
    float f = (float(i) + .5) / 20., a = float(i) * 2.39996 + spin;
    vec3 v = at(vUv + vec2(cos(a) / aspect, sin(a)) * radius * sqrt(f)) - p;
    float dist = length(v);
    occ += max(0., dot(n, v) / (dist + 1e-4) - .12) * (1. - smoothstep(R * .5, R * 1.6, dist));
  }
  gl_FragColor = vec4(vec3(clamp(1. - occ / 20. * 2.1, .35, 1.)), 1.);
}`;
const MIX = `
uniform sampler2D tColor, tAO, tDepth; uniform vec2 size; uniform mat4 invProj; varying vec2 vUv;
float z(vec2 uv){ vec4 p = invProj * vec4(0., 0., texture2D(tDepth, uv).r * 2. - 1., 1.); return p.z / p.w; }
void main(){
  float c = z(vUv), sum = 0., w = 0.;
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
    vec2 uv = vUv + vec2(x, y) * size; float k = 1. / (1. + abs(z(uv) - c) * 30.);
    sum += texture2D(tAO, uv).r * k; w += k;
  }
  vec4 col = texture2D(tColor, vUv); gl_FragColor = vec4(col.rgb * (sum / w), col.a);
}`;

class Occlusion extends Pass {
  constructor(camera) {
    super(); this.camera = camera; this.rt = new THREE.WebGLRenderTarget(1, 1);
    const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    const u = () => ({ value: null });
    this.ao = mat(AO, { tDepth: u(), proj: { value: new THREE.Matrix4() }, invProj: { value: new THREE.Matrix4() }, size: { value: new THREE.Vector2() } });
    this.mix = mat(MIX, { tColor: u(), tAO: { value: this.rt.texture }, tDepth: u(), invProj: this.ao.uniforms.invProj, size: this.ao.uniforms.size });
    this.quad = new FullScreenQuad(this.ao);
  }
  setSize(w, h) { this.rt.setSize(w, h); this.ao.uniforms.size.value.set(1 / w, 1 / h); }
  render(renderer, write, read) {
    const a = this.ao.uniforms; a.tDepth.value = read.depthTexture; a.proj.value.copy(this.camera.projectionMatrix); a.invProj.value.copy(this.camera.projectionMatrixInverse);
    this.quad.material = this.ao; renderer.setRenderTarget(this.rt); this.quad.render(renderer);
    this.mix.uniforms.tColor.value = read.texture; this.mix.uniforms.tDepth.value = read.depthTexture;
    this.quad.material = this.mix; renderer.setRenderTarget(write); this.quad.render(renderer);
  }
  dispose() { this.rt.dispose(); this.ao.dispose(); this.mix.dispose(); this.quad.dispose(); }
}

export default function makePost(renderer, scene, camera) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
  const composer = new EffectComposer(renderer, rt);
  const ao = new Occlusion(camera), bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .15, .35, 1.05), out = new OutputPass();
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(ao); composer.addPass(bloom); composer.addPass(out);
  return {
    size(w, h, ratio) { composer.setPixelRatio(ratio); composer.setSize(w, h); },
    render(light) { bloom.strength = .32 - .23 * light; composer.render(); },
    dispose() { composer.dispose(); ao.dispose(); bloom.dispose(); out.dispose(); },
  };
}
