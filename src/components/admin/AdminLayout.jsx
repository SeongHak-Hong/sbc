import React, { useEffect, useRef, useState } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { auth } from '../../firebase';
import { signOut } from 'firebase/auth';
import useMediaQuery from '../../hooks/useMediaQuery';
import styles from './AdminLayout.module.css';

// 다음세대 소식은 이제 나눔터(교회소식)에서 관리한다는 말풍선. 닫으면 이 브라우저에서는 다시 뜨지 않는다
const TIP_KEY = 'sbc-admin-tip-nextgen-news';

// 중보기도(중보기도팀 화면): 기도 정원처럼 서버 함수 준비가 끝나기 전까지 개발 화면(npm run dev)에서만 보인다.
// 여는 순서는 docs/prayer-setup.md (App.jsx 의 /manager-lounge/prayer 주소와 함께 연다)
const SHOW_PRAYER = import.meta.env.DEV;
const PRAYER_PATH = '/manager-lounge/prayer';

const AdminLayout = () => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [showTip, setShowTip] = useState(() => {
        try { return localStorage.getItem(TIP_KEY) !== 'closed'; } catch { return true; }
    });
    const closeTip = () => {
        setShowTip(false);
        try { localStorage.setItem(TIP_KEY, 'closed'); } catch { /* 저장이 막혀 있으면 이번에만 닫힌다 */ }
    };

    // 휴대폰(768px 미만): 위 막대의 메뉴 단추를 누르면 오른쪽에서 메뉴가 나온다
    const isPhone = useMediaQuery('(max-width: 767px)');
    const [menuOpen, setMenuOpen] = useState(false);
    const drawerOpen = isPhone && menuOpen;
    const menuButtonRef = useRef(null);
    const drawerCloseRef = useRef(null);
    const closeMenu = () => {
        setMenuOpen(false);
        menuButtonRef.current?.focus({ preventScroll: true });
    };

    // 메뉴가 열려 있는 동안: 뒤 화면 스크롤을 멈추고, 첫 초점은 '닫기', Esc로 닫는다
    useEffect(() => {
        if (!drawerOpen) return undefined;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.lenis?.stop();
        drawerCloseRef.current?.focus({ preventScroll: true });
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            setMenuOpen(false);
            menuButtonRef.current?.focus({ preventScroll: true });
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prev;
            window.lenis?.start();
            document.removeEventListener('keydown', onKey);
        };
    }, [drawerOpen]);

    // '중보기도' 옆 숫자: 확인할 기도(새로 온 기도 · 고친 글 · 감사 한 줄) 수.
    // 처음 한 번 묻고, 중보기도 화면에 있는 동안은 그 화면이 바뀔 때마다 알려 준다(Outlet context)
    const [prayerReview, setPrayerReview] = useState(0);
    const firstPath = useRef(pathname);
    useEffect(() => {
        if (!SHOW_PRAYER || firstPath.current.startsWith(PRAYER_PATH)) return undefined;
        let alive = true;
        import('../../lib/prayerTeam')
            .then(({ teamApi }) => teamApi.list())
            .then((result) => {
                if (alive) setPrayerReview(result.prayers.filter((p) => p.review).length);
            })
            .catch(() => { /* 숫자를 못 받아도 메뉴는 그대로 쓴다 */ });
        return () => { alive = false; };
    }, []);
    const reviewLabel = prayerReview > 0 ? `, 확인할 기도 ${prayerReview}개` : '';

    useEffect(() => {
        // 동적 Noindex 삽입
        let meta = document.querySelector('meta[name="robots"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'robots';
            document.head.appendChild(meta);
        }
        meta.content = 'noindex, nofollow';

        return () => {
            // 관리자 페이지를 벗어나면 원래대로 복구 (선택 사항)
            meta.content = 'index, follow';
        };
    }, []);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate('/manager-lounge/login');
        } catch (error) {
            console.error('로그아웃 실패:', error);
        }
    };

    return (
        <div className={styles.adminContainer}>
            {/* 휴대폰 위 막대 */}
            <header className={styles.topbar}>
                <p className={styles.topbarTitle}>관리자 라운지</p>
                <button
                    ref={menuButtonRef}
                    type="button"
                    className={styles.menuButton}
                    aria-expanded={drawerOpen}
                    aria-controls="admin-menu"
                    aria-label={`메뉴 열기${reviewLabel}`}
                    onClick={() => setMenuOpen(true)}
                >
                    {prayerReview > 0 && <span className={styles.count} aria-hidden="true">{prayerReview}</span>}
                    <span className="material-symbols-outlined" aria-hidden="true" translate="no">menu</span>
                </button>
            </header>
            {drawerOpen && <div className={styles.scrim} onClick={closeMenu} aria-hidden="true" />}
            <aside
                id="admin-menu"
                className={`${styles.sidebar} ${drawerOpen ? styles.sidebarOpen : ''}`}
                aria-label="관리자 메뉴"
                data-lenis-prevent
            >
                <div className={styles.logo}>
                    <h2>관리자 라운지</h2>
                    <button ref={drawerCloseRef} type="button" className={styles.drawerClose} aria-label="메뉴 닫기" onClick={closeMenu}>
                        <span className="material-symbols-outlined" aria-hidden="true" translate="no">close</span>
                    </button>
                </div>
                {/* 메뉴에서 고르면 휴대폰 메뉴는 닫힌다 */}
                <nav className={styles.nav} onClick={(e) => { if (e.target.closest('a')) setMenuOpen(false); }}>
                    <NavLink to="/manager-lounge" end className={({ isActive }) => isActive ? `${styles.navItem} ${styles.active}` : styles.navItem}>
                        <span className="material-symbols-outlined" translate="no">dashboard</span>
                        대시보드 홈
                    </NavLink>
                    <NavLink
                        to="/manager-lounge/gallery"
                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                    >
                        <span className="material-symbols-outlined" translate="no">photo_library</span>
                        갤러리 관리
                    </NavLink>
                    <NavLink 
                        to="/manager-lounge/cellgroups"
                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                    >
                        <span className="material-symbols-outlined" translate="no">groups</span>
                        구역 안내 관리
                    </NavLink>
                    {SHOW_PRAYER && (
                        <NavLink
                            to={PRAYER_PATH}
                            className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                        >
                            <span className="material-symbols-outlined" translate="no">volunteer_activism</span>
                            중보기도
                            {prayerReview > 0 && (
                                <>
                                    <span className={styles.count} aria-hidden="true">{prayerReview}</span>
                                    <span className={styles.srOnly}>{reviewLabel}</span>
                                </>
                            )}
                        </NavLink>
                    )}
                    <NavLink 
                        to="/manager-lounge/missions"
                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                    >
                        <span className="material-symbols-outlined" translate="no">public</span>
                        선교전도 관리
                    </NavLink>
                    <NavLink 
                        to="/manager-lounge/schedule"
                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                    >
                        <span className="material-symbols-outlined" translate="no">event</span>
                        교회 일정 관리
                    </NavLink>
                    <div className={styles.tipAnchor}>
                    <NavLink to="/manager-lounge/posts" className={({ isActive }) => isActive ? `${styles.navItem} ${styles.active}` : styles.navItem}>
                        <span className="material-symbols-outlined" translate="no">forum</span>
                        나눔터 (소식/주보)
                    </NavLink>
                    {showTip && (
                        <div className={styles.navTip} role="note">
                            <p>다음세대 소식도 여기서 올리고 고쳐요. 분류에서 '다음세대'를 고르고, 제목 앞에 부서 이름을 적어 주세요. (예: 유치부 여름성경학교)</p>
                            <button type="button" onClick={closeTip}>알겠어요</button>
                        </div>
                    )}
                    </div>
                    <NavLink 
                        to="/manager-lounge/members-news"
                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                    >
                        <span className="material-symbols-outlined" translate="no">diversity_1</span>
                        공지사항 관리
                    </NavLink>
                    <NavLink 
                        to="/manager-lounge/member-business"
                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                    >
                        <span className="material-symbols-outlined" translate="no">storefront</span>
                        성도 사업체 관리
                    </NavLink>
                    <NavLink 
                        to="/manager-lounge/feedback"
                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                    >
                        <span className="material-symbols-outlined" translate="no">bug_report</span>
                        개발/수정 요청
                    </NavLink>
                </nav>
                <div className={styles.sidebarFooter}>
                    <button onClick={handleLogout} className={styles.logoutBtn}>로그아웃</button>
                    <a href="/" target="_blank" rel="noreferrer" className={styles.homeLink}>홈페이지 보기</a>
                </div>
            </aside>
            <main className={styles.mainContent} inert={drawerOpen}>
                <Outlet context={{ setPrayerReview }} />
            </main>
        </div>
    );
};

export default AdminLayout;
