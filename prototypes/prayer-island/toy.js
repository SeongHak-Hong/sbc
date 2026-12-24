// 기도 섬 · 장난감 재질과 빛 (섬 화면과 캐릭터 화면이 함께 써요)
import * as THREE from 'three';

// 낮과 저녁 (해는 그리지 않고 하늘빛과 불빛만 바꿔요)
export const SKY = {
  day: { top: '#A9D6F3', mid: '#DCEFFB', low: '#FFF3EA', mist: '#F8FAFF', c0: '#BFD2F0', c1: '#E6EEFB', c2: '#FFFFFF', haze: '#F3F6FC', sun: '#FFF1DE', sunI: 2.15, sky: '#E3F1FF', ground: '#FBE4D6', hemi: 1.72, night: 0, ray: .55 },
  eve: { top: '#7E8FD0', mid: '#B9B2E2', low: '#F8D6D2', mist: '#CFCBEC', c0: '#8E95CF', c1: '#B4B4E2', c2: '#E6D8EE', haze: '#CBC3E6', sun: '#FFD2BE', sunI: .95, sky: '#AEB7F0', ground: '#D9B4C6', hemi: 1.42, night: 1, ray: .20 },
};

// 모든 재질이 함께 쓰는 값
export const U = {
  uTime: { value: 0 }, uCurve: { value: .0175 }, uFocusZ: { value: 0 }, uNight: { value: 0 }, uGrass: { value: null },
  uMist: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uHazeR: { value: new THREE.Vector2(11, 26) }, uSway: { value: 1 },
};

// 찰흙 빛: 빛이 옆과 앞까지 부드럽게 감싸고, 그늘로 갈수록 살굿빛이 돌아요 (빨강이 가장 멀리 번져요)
const LAMBERT = THREE.ShaderChunk.lights_lambert_pars_fragment; const FLAT = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
if (!LAMBERT.includes(FLAT)) console.warn('three.js 판이 바뀌어 찰흙 빛을 못 넣었어요');
const CLAY = LAMBERT.replace(FLAT, 'const vec3 wrap = vec3(.90, .72, .60); vec3 dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + wrap ) / ( 1. + wrap ) );');

// 물: 흰 얼룩 대신, 가는 빛줄이 그물처럼 천천히 어른거려요
const WATER = `
  vec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float web(vec2 p, float t, float w) { vec2 n = floor(p); vec2 f = fract(p); float a = 8.; float b = 8.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); float d = length(g + .5 + .36 * sin(t + 6.2831 * hash2(n + g)) - f); if (d < a) { b = a; a = d; } else b = min(b, d); }
    return 1. - smoothstep(0., w, b - a); }`;

// 장난감 재질: 꼭짓점 색 + 땅 굽음 + 아래쪽은 구름에 잠김 + 지붕·문 색 바꾸기 + 창문 불
// clay: 동물에 쓰는 찰흙 빛 · thin: 꽃잎과 잎처럼 얇은 것 (양면) · flow: 흐르는 물 (scenery.js)
export function toy({ roof, door, lit = 0, clay = false, thin = false, flow = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); if (thin || flow) m.side = THREE.DoubleSide; if (flow) { m.defines = { FLOW: 1 }; m.transparent = true; m.depthWrite = false; } if (clay) { m.defines = { CLAY: 1 }; m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; }      // 안쪽 면까지 그려야 턱 밑처럼 스치듯 보이는 곳에 가는 틈이 비치지 않아요
  const own = {
    uRoof: { value: new THREE.Color(roof || '#fff') }, uDoor: { value: new THREE.Color(door || '#fff') },
    uTint: { value: new THREE.Vector2(roof ? 1 : 0, door ? 1 : 0) }, uLit: { value: lit }, uRise: { value: 0 },
  };
  m.userData.u = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uCurve, uFocusZ, uSway, uRise; uniform vec3 uRoof, uDoor; uniform vec2 uTint;
        varying vec3 vW; varying float vPid;
        #ifdef FLOW
          attribute vec4 aFlow; varying vec4 vFlow;
        #endif`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef FLOW
          vFlow = aFlow;
        #endif
        vPid = floor(color.a * 255. + .5); vColor.a = 1.;
        #ifdef USE_INSTANCING_COLOR
          if (vPid < 11.5) vColor.rgb = color.rgb; // 하나하나 다른 빛깔은 꽃잎(12)과 돌(13)에만
        #endif
        { float l = dot(vColor.rgb, vec3(.33, .5, .17));
          if (vPid == 1.) vColor.rgb = mix(vColor.rgb, uRoof * min(1.25, l / .36), uTint.x);
          else if (vPid == 2.) vColor.rgb = mix(vColor.rgb, uDoor * min(1.2, l / .26), uTint.y); }`)
      .replace('#include <project_vertex>', `
        vec4 wPos = vec4(transformed, 1.); if (wPos.y < -1.) wPos.y = -1. + (wPos.y + 1.) * .4; // 섬 밑동 끝은 구름에 잠기게
        if (vPid == 8.) wPos.x += sin(uTime * 6.5 + wPos.z * 16. + modelMatrix[1][1] * 40.) * .034 * (1. - smoothstep(-.17, .05, wPos.z)); // 금붕어 꼬리 (크기가 저마다 달라 박자도 달라요)
        #ifdef USE_INSTANCING
          wPos = instanceMatrix * wPos;
        #endif
        wPos = modelMatrix * wPos;
        if (vPid > 10.5 && vPid < 12.5) wPos.x += uSway * clamp(wPos.y, 0., 1.6) * (sin(uTime * 1.2 + wPos.x * 1.3 + wPos.z * .9) * .014 + sin(uTime * 2.3 + wPos.x * 3.1) * .005);
        vW = wPos.xyz;
        vec4 cPos = wPos; float dz = cPos.z - uFocusZ;
        cPos.y -= uCurve * dz * dz;
        vec4 mvPosition = viewMatrix * cPos;
        gl_Position = projectionMatrix * mvPosition;`);
    if (clay) s.fragmentShader = s.fragmentShader.replace('#include <lights_lambert_pars_fragment>', CLAY);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uNight, uLit, uFocusZ; uniform vec3 uMist, uHaze; uniform vec2 uHazeR; uniform sampler2D uGrass;
        varying vec3 vW; varying float vPid; ${WATER}
        #ifdef FLOW
          varying vec4 vFlow;
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pid = floor(vPid + .5); vec3 glow = vec3(0.);
        if (pid == 7.) { // 풀밭: 넓고 옅은 얼룩 위에, 그늘진 풀포기와 빛 받은 풀끝을 덧칠해요 (grain.webp)
          vec3 g = texture2D(uGrass, vW.xz * .40).rgb; vec3 c = diffuseColor.rgb * (.97 + .09 * texture2D(uGrass, vW.xz * .11 + .3).b);
          c = mix(c, c * vec3(.74, .88, .80), g.g * .62); diffuseColor.rgb = mix(c, c * vec3(1.18, 1.12, .98) + vec3(.02, .03, 0.), g.r * .62); }
        else if (pid == 13.) { vec2 q = vW.xz + vW.y * vec2(.7, -.9); diffuseColor.rgb *= .915 + .10 * texture2D(uGrass, q * 1.45).b + .07 * texture2D(uGrass, q.yx * 3.6 + .4).b; } // 돌: 손으로 칠한 듯한 옅은 얼룩
        else if (pid == 3.) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .78, .40), uLit * .9); glow = uLit * vec3(.34, .22, .07) * (.7 + uNight * 1.1); }
        else if (pid == 4.) glow = vec3(.50, .34, .12) * (.12 + uNight * .60);
        else if (pid == 5.) { vec2 p = vW.xz + .05 * sin(vW.zx * 9. + uTime * .5); float part = smoothstep(-.35, .75, sin(vW.x * 3.1 + uTime * .31) * sin(vW.z * 3.7 - uTime * .23)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .98, 1.), web(p * 4.4, uTime * .55, .15) * (.10 + .34 * part)); }
        else if (pid == 8.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .78, .92), .14 + .30 * web(vW.xz * 4.4, uTime * .55, .15)); // 물 바로 아래에서 헤엄치는 금붕어
        #ifdef FLOW
          { float u = vFlow.x; float y = vFlow.y; float fall = vFlow.z; float e = abs(u); const vec3 foam = vec3(1.18, 1.38, 1.46);
            float part = .35 + .65 * smoothstep(-.5, .8, sin(y * 3.1 - uTime * .7) * sin(y * 1.3 + u * 2.4 + uTime * .3));
            float s = web(vec2(u * 1.7 + 3., y * 1.8 - uTime * .85), uTime * .5, .15) * part; // 잔잔한 물결: 흐르는 쪽으로 길쭉한 빛줄
            float w = sin(u * 7. + sin(y * 2.1 - uTime * 3.1) * .9 + 1.3) + .7 * sin(u * 13. + sin(y * 3.3 - uTime * 4.3) * .8) + .6 * sin(u * 4.1 - y * 1.4 + uTime * 3.2); // 떨어지는 물줄기
            vec3 c = mix(vec3(.17, .78, 1.0), vec3(.50, 1.05, 1.10), smoothstep(.25, 1., e)); c = mix(c, vec3(.58, 1.08, 1.24), fall * .8);
            c = mix(c, foam, max(mix(s * .46, smoothstep(-.5, 1.6, w) * .85, fall), smoothstep(.82, 1., e) * mix(.45, .5, fall))); c = mix(c, foam, smoothstep(.04, .30, fall) * (1. - smoothstep(.35, .85, fall)) * .55); // 섬 끝에서 꺾이는 자리의 흰 물살
            float r = length(vec2(u * .19, y - .10)); c = mix(c, foam, (1. - fall) * max(.85 * (1. - smoothstep(.025, .065, r)), .42 * smoothstep(.45, .95, sin(r * 74. - uTime * 5.)) * (1. - smoothstep(.06, .20, r)))); // 물이 떨어지는 자리
            diffuseColor = vec4(c, vFlow.w * (1. - fall * smoothstep(.70, 1., e) * .85)); }
        #endif`)
      .replace('#include <opaque_fragment>', `
        { float fr = 1. - max(dot(normal, normalize(vViewPosition)), 0.); outgoingLight += diffuseColor.rgb * fr * fr * fr * mix(.30, .22, uNight) + glow; }
        #ifdef CLAY
          { float white = smoothstep(.42, .74, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))); outgoingLight *= 1. + uNight * white * vec3(.58, .80, .66); } // 하얀 털은 저녁에도 하얗게
        #endif
        #include <opaque_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uMist, 1. - smoothstep(-1.80, -.55, vW.y));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, smoothstep(uHazeR.x, uHazeR.y, uFocusZ - vW.z) * .72);`);
  };
  m.customProgramCacheKey = () => (clay ? 'toy-clay' : flow ? 'toy-flow' : 'toy');
  return m;
}
