import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { auth } from '../../firebase';
import { signOut } from 'firebase/auth';
import styles from './AdminLayout.module.css';

// 다음세대 소식은 이제 나눔터(교회소식)에서 관리한다는 말풍선. 닫으면 이 브라우저에서는 다시 뜨지 않는다
const TIP_KEY = 'sbc-admin-tip-nextgen-news';

const AdminLayout = () => {
    const navigate = useNavigate();
    const [showTip, setShowTip] = useState(() => {
        try { return localStorage.getItem(TIP_KEY) !== 'closed'; } catch { return true; }
    });
    const closeTip = () => {
        setShowTip(false);
        try { localStorage.setItem(TIP_KEY, 'closed'); } catch { /* 저장이 막혀 있으면 이번에만 닫힌다 */ }
    };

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
            <aside className={styles.sidebar}>
                <div className={styles.logo}>
                    <h2>관리자 라운지</h2>
                </div>
                <nav className={styles.nav}>
                    <NavLink to="/manager-lounge" end className={({ isActive }) => isActive ? `${styles.navItem} ${styles.active}` : styles.navItem}>
                        <span className="material-symbols-outlined" translate="no">dashboard</span>
                        대시보드 홈
                    </NavLink>
                    <NavLink 
                        to="/manager-lounge/nextgen"
                        className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                    >
                        <span className="material-symbols-outlined" translate="no">child_care</span>
                        다음세대 관리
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
                    {auth.currentUser?.email === 'ing6023@gmail.com' && (
                        <NavLink 
                            to="/manager-lounge/migration"
                            className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
                        >
                            <span className="material-symbols-outlined" translate="no">upload_file</span>
                            데이터 마이그레이션
                        </NavLink>
                    )}
                </nav>
                <div className={styles.sidebarFooter}>
                    <button onClick={handleLogout} className={styles.logoutBtn}>로그아웃</button>
                    <a href="/" target="_blank" rel="noreferrer" className={styles.homeLink}>홈페이지 보기</a>
                </div>
            </aside>
            <main className={styles.mainContent}>
                <Outlet />
            </main>
        </div>
    );
};

export default AdminLayout;
