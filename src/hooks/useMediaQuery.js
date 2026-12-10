import { useCallback, useSyncExternalStore } from 'react';

// 화면 폭 같은 미디어 쿼리가 맞는지 (바뀌면 다시 그린다)
const useMediaQuery = (query) => {
    const subscribe = useCallback((onChange) => {
        const list = window.matchMedia(query);
        list.addEventListener('change', onChange);
        return () => list.removeEventListener('change', onChange);
    }, [query]);
    return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
};

export default useMediaQuery;
