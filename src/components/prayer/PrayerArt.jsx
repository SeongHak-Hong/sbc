import React from 'react';

// 중보기도 화면들이 함께 쓰는 작은 그림: 중보기도회(사람들) · 확인 · 닫기.

export const PeopleIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle cx="8.5" cy="7.6" r="3.3" fill="#37ABEA" />
        <path d="M2.6 19.4c.5-3.9 3-6.1 5.9-6.1s5.4 2.2 5.9 6.1Z" fill="#37ABEA" />
        <circle cx="16.4" cy="8.8" r="2.7" fill="#9ACDEF" />
        <path d="M14.2 14.1a5 5 0 0 1 2.2-.5c2.5 0 4.6 1.9 5 5.8h-6.1Z" fill="#9ACDEF" />
    </svg>
);

export const CheckIcon = () => (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d="M4.5 10.5l3.5 3.5 7.5-8" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const CloseIcon = () => (
    <svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <path d="M13 13l10 10M23 13L13 23" />
    </svg>
);
