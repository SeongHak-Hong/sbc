import { useEffect, useRef, useState } from 'react';

// 쓰던 글 지키기: 창이 닫혀도(바깥을 잘못 눌러도) 적던 글이 남아 있어, 다시 열면 이어서 쓴다.
// 이 화면이 떠 있는 동안 기억만 하고, 기기에도 서버에도 저장하지 않는다 (건강 · 신앙 이야기가 담긴 글이라).
const kept = new Map();

export const dropDraft = (...names) => names.forEach((name) => kept.delete(name));
export const dropAllDrafts = () => kept.clear();

/** blank: 처음 모습, worth(draft): 남겨 둘 만큼 적었는지. found 는 남아 있던 글로 열렸다는 뜻 */
export const useDraft = (name, blank, worth) => {
    const first = useRef(blank);
    const check = useRef(worth);
    const [draft, setDraft] = useState(() => kept.get(name) || blank);
    const [found, setFound] = useState(() => kept.has(name));

    useEffect(() => {
        if (check.current(draft)) kept.set(name, draft);
        else kept.delete(name);
    }, [name, draft]);

    return {
        draft,
        found,
        put: (patch) => setDraft((now) => ({ ...now, ...patch })),
        reset: () => {
            setDraft(first.current);
            setFound(false);
        },
    };
};
