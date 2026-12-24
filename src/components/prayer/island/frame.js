// 첫 화면에서 하늘 마을이 놓이는 자리 (three.js 없이 셈만).
// 3D 카메라(world.js)와, 3D 를 받는 동안 보여 주는 그림(IslandBits.jsx 의 Still)이 같은 셈을 쓴다. 그래서 그림 위에 3D 가 겹쳐 떠도 섬이 움직이지 않는다.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * w · h: 화면 크기(px), top: 섬이 들어갈 자리가 시작되는 높이(px). 휴대폰은 첫 화면 단추 아래, 넓은 화면은 머리말 아래
 * land: 화면 너비에 담기는 땅의 너비(3D 단위) · shift: 화면 가운데에서 오른쪽으로 비켜난 만큼(화면 너비 = 1) · cross: 장미 문 십자가 끝의 높이(px)
 */
export const heroFrame = (w, h, top) => {
    const a = w / h;
    if (a < 1.1) return { wide: false, land: 8.35, shift: 0, cross: top + clamp(h * 0.125, 44, 108) };
    // 가로로 덜 긴 화면(태블릿)에서는 섬을 조금 줄여 글과 겹치지 않게
    const t = clamp((a - 1.2) / 0.4, 0, 1);
    const roomy = t * t * (3 - 2 * t);
    return { wide: true, land: 9.9 * a * lerp(1.06, 0.84, roomy), shift: lerp(0.21, 0.17, roomy), cross: top + clamp(h * 0.13, 40, 130) };
};

// 3D 를 받는 동안 보여 주는 그림. prototypes/prayer-island/blender/still.mjs 가 이 값대로 찍는다 (바꾸면 그림도 다시 찍는다)
// land: 그림 너비에 담긴 땅의 너비 · x: 마을 가운데 · cross: 십자가 끝의 높이 (그림 너비 = 1)
export const PICTURE = {
    tall: { land: 8.35, x: 0.5, cross: 1 },
    wide: { land: 16.4, x: 0.61, cross: 0.128 },
};

/** 그 그림을 3D 와 똑같은 자리와 크기로 놓으려면: 화면 왼쪽 위에서 잰 px */
export const stillBox = (w, h, top) => {
    const frame = heroFrame(w, h, top);
    const picture = PICTURE[frame.wide ? 'wide' : 'tall'];
    const width = (w * picture.land) / frame.land;
    return { wide: frame.wide, left: w * (0.5 + frame.shift) - picture.x * width, top: frame.cross - picture.cross * width, width };
};
