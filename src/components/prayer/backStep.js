import { useEffect, useLayoutEffect, useRef } from 'react';

// 휴대폰의 '뒤로 가기'(브라우저의 뒤로 단추도): 창이 열려 있으면 페이지를 떠나지 않고 한 걸음 앞 화면으로 돌아간다.
// 창이 한 걸음 열릴 때마다 같은 주소로 방문 기록을 한 칸 쌓아 둔다. 뒤로 가기로 한 칸이 빠지면 맨 위의 창에 알리고,
// 닫기 단추로 닫으면 쌓아 둔 칸도 함께 거둔다. 그래서 창이 모두 닫힌 뒤의 뒤로 가기는 원래대로 앞 페이지로 간다.
// 칸은 누를 때마다 하나씩 쌓는다 (사람이 누르지 않았는데 쌓은 칸은 크롬이 뒤로 가기에서 건너뛴다).
const MARK = 'prayerStep';
const opened = []; // 열려 있는 것들 { steps, back }. 나중에 열린 것이 뒤에 온다
let users = 0;
let timer = 0;
let clearing = 0; // 쌓은 칸을 거두는 중

const piled = () => window.history.state?.[MARK] || 0;
const wanted = () => opened.reduce((sum, one) => sum + one.steps, 0);

// 브라우저는 방문 기록을 옮길 때 그 칸을 떠나던 자리로 화면을 되돌린다. 목록과 섬길, 섬에서 섬으로 옮겨 다닌 자리는 페이지가 스스로 맞추므로,
// 칸을 쌓아 둔 동안에는 되돌리지 않게 한다. 창이 모두 닫히면 원래대로 둔다 (다른 페이지에 갔다 돌아올 때는 브라우저가 맞춘다)
let usual = null;
const holdScroll = () => {
    if (usual === null) usual = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
};
const freeScroll = () => {
    if (usual === null || wanted() || piled()) return;
    window.history.scrollRestoration = usual;
    usual = null;
};

// 쌓은 칸 수를 열려 있는 걸음 수에 맞춘다 (여러 창이 한꺼번에 바뀌어도 마지막 모습으로 한 번만)
const settle = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
        if (clearing) return; // 다 거두고 나서 onPop 이 다시 맞춘다
        const want = wanted();
        if (want || piled()) holdScroll();
        for (let n = piled() + 1; n <= want; n += 1) {
            window.history.pushState({ ...window.history.state, [MARK]: n }, '');
            holdScroll(); // 새로 쌓은 칸에도
        }
        if (piled() > want) {
            clearing = setTimeout(() => { clearing = 0; }, 1000); // 브라우저가 알려 주지 않아도 멈춰 있지 않게
            window.history.go(want - piled());
        }
        setTimeout(freeScroll, 500); // 브라우저가 자리를 다 맞춘 뒤에
    }, 0);
};

const onPop = () => {
    if (clearing) {
        clearTimeout(clearing);
        clearing = 0;
        settle();
        return;
    }
    let gone = wanted() - piled();
    if (gone < 0) settle(); // '앞으로 가기'로 되돌아온 칸은 바로 거둔다
    [...opened].reverse().forEach((one) => {
        if (gone <= 0) return;
        const take = Math.min(one.steps, gone);
        gone -= take;
        if (one.back(one.steps - take) === false) settle(); // 지금은 닫을 수 없으면 칸을 다시 쌓아 둔다
    });
};

/**
 * steps: 지금 몇 걸음 들어와 있는지 (0 이면 닫힘)
 * onBack(left): 뒤로 가기를 눌렀을 때. left 걸음만 남기고 돌아간다. 장면이 끝난 뒤에 닫을 거면 false 를 돌려준다
 */
export const useBackStep = (steps, onBack) => {
    const me = useRef({ steps: 0, back: null });
    useLayoutEffect(() => {
        me.current.back = onBack;
    });

    useEffect(() => {
        const one = me.current;
        if (users === 0) window.addEventListener('popstate', onPop);
        users += 1;
        return () => {
            users -= 1;
            if (users === 0) window.removeEventListener('popstate', onPop);
            const at = opened.indexOf(one);
            if (at >= 0) opened.splice(at, 1);
            settle();
        };
    }, []);

    useEffect(() => {
        const one = me.current;
        one.steps = steps;
        const at = opened.indexOf(one);
        if (steps && at < 0) opened.push(one);
        if (!steps && at >= 0) opened.splice(at, 1);
        settle();
    }, [steps]);
};
