import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import VisitStatsCard from '../../components/admin/VisitStatsCard';

const AdminDashboard = () => {
    const quickLinks = [
        { title: '나눔터 (소식/주보)', desc: '교회 소식과 주보를 업로드하고 관리합니다.', icon: 'forum', path: '/manager-lounge/posts', color: '#3B82F6', bg: '#EFF6FF' },
        { title: '구역 안내 관리', desc: '구역별 모임 안내 및 교구 정보를 관리합니다.', icon: 'groups', path: '/manager-lounge/cellgroups', color: '#F59E0B', bg: '#FFFBEB' },
        { title: '선교전도 관리', desc: '국내외 선교 현황 및 전도 관련 정보를 관리합니다.', icon: 'public', path: '/manager-lounge/missions', color: '#8B5CF6', bg: '#F5F3FF' },
        { title: '교회 일정 관리', desc: '교회의 주요 행사 및 월별 일정을 관리합니다.', icon: 'event', path: '/manager-lounge/schedule', color: '#EC4899', bg: '#FDF2F8' },
        { title: '성도 소식 관리', desc: '성도들의 경조사 및 특별한 소식을 관리합니다.', icon: 'diversity_1', path: '/manager-lounge/members-news', color: '#14B8A6', bg: '#F0FDFA' },
        { title: '성도 사업체 관리', desc: '성도들이 운영하는 사업체 정보를 등록하고 관리합니다.', icon: 'storefront', path: '/manager-lounge/member-business', color: '#F43F5E', bg: '#FFF1F2' },
    ];

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    };

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '40px' }}>
            {/* Hero Section */}
            <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                    background: 'linear-gradient(135deg, #1E3A8A 0%, #3B82F6 100%)',
                    borderRadius: '16px',
                    padding: '40px',
                    color: '#fff',
                    marginBottom: '32px',
                    boxShadow: '0 10px 25px -5px rgba(59, 130, 246, 0.5)'
                }}
            >
                {/* 전역 h1 색(index.css)이 상자의 흰색을 덮지 않도록 물려받게 한다 */}
                <h1 style={{ fontSize: '32px', marginBottom: '12px', color: 'inherit' }}>
                    환영합니다, 관리자님! 👋
                </h1>
                <p style={{ fontSize: '16px', color: '#DBEAFE', opacity: 0.9, maxWidth: '600px', margin: 0 }}>
                    신탄진침례교회 웹사이트의 모든 콘텐츠를 관리할 수 있는 통합 대시보드입니다.<br/>
                    원하시는 메뉴를 선택하여 데이터를 간편하게 수정하고 업데이트하세요.
                </p>
            </motion.div>

            {/* 홈페이지 소식 (방문 통계) */}
            <VisitStatsCard />

            {/* Quick Links Grid */}
            <motion.div 
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '24px',
                    marginBottom: '48px'
                }}
            >
                {quickLinks.map((link, idx) => (
                    <motion.div key={idx} variants={itemVariants}>
                        <Link 
                            to={link.path}
                            style={{
                                display: 'block',
                                textDecoration: 'none',
                                backgroundColor: '#fff',
                                padding: '24px',
                                borderRadius: '16px',
                                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                                border: '1px solid #F3F4F6',
                                transition: 'all 0.3s ease',
                                height: '100%',
                                boxSizing: 'border-box'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-4px)';
                                e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)';
                                e.currentTarget.style.borderColor = link.color;
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'none';
                                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)';
                                e.currentTarget.style.borderColor = '#F3F4F6';
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
                                <div style={{ 
                                    width: '48px', height: '48px', borderRadius: '12px', 
                                    backgroundColor: link.bg, color: link.color,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    marginRight: '16px'
                                }}>
                                    <span className="material-symbols-outlined" style={{ fontSize: '24px' }} translate="no">{link.icon}</span>
                                </div>
                                <h3 style={{ fontSize: '18px',  color: '#1F2937', margin: 0 }}>
                                    {link.title}
                                </h3>
                            </div>
                            <p style={{ color: '#6B7280', fontSize: '14px',  margin: 0 }}>
                                {link.desc}
                            </p>
                        </Link>
                    </motion.div>
                ))}
            </motion.div>
        </div>
    );
};

export default AdminDashboard;
