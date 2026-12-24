import React from 'react';

// 중보기도 화면들이 함께 쓰는 작은 그림: 중보기도회(사람들) · 확인 · 닫기, 그리고 '내 기도' 버튼과 알림 줄의 선 그림.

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

const Line = ({ children }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {children}
    </svg>
);

export const LetterIcon = () => <Line><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="M4.6 7.4l7.4 5.7 7.4-5.7" /></Line>;
export const PencilIcon = () => <Line><path d="M5 19l.9-3.9 9.8-9.8a1.9 1.9 0 0 1 2.7 0l.3.3a1.9 1.9 0 0 1 0 2.7l-9.8 9.8L5 19z" /><path d="M13.9 7.1l3 3" /></Line>;
export const CalendarIcon = () => <Line><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M4 10h16M8.5 3.6v3.6M15.5 3.6v3.6M12 12.4v4.8M9.6 14.8h4.8" /></Line>;
export const DoneIcon = () => <Line><circle cx="12" cy="12" r="8.2" /><path d="M8.4 12.2l2.5 2.5 4.8-5.2" /></Line>;
export const TrashIcon = () => <Line><path d="M5 7h14M9.4 7V5.4c0-.8.6-1.4 1.4-1.4h2.4c.8 0 1.4.6 1.4 1.4V7M7 7l.8 11.1c.1 1.1.9 1.9 2 1.9h4.4c1.1 0 1.9-.8 2-1.9L17 7M10.5 11v5M13.5 11v5" /></Line>;
export const ClockIcon = () => <Line><circle cx="12" cy="12" r="8.2" /><path d="M12 7.6V12l3 2" /></Line>;
export const NextIcon = () => <Line><path d="M9.5 6l6 6-6 6" /></Line>;
export const BackIcon = () => <Line><path d="M14.5 6l-6 6 6 6" /></Line>;

export const HeartIcon = () => (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 19.6S4 15.1 4 9.6A4.1 4.1 0 0 1 12 7.8a4.1 4.1 0 0 1 8 1.8c0 5.5-8 10-8 10z" style={{ fill: 'var(--island-coral)' }} />
    </svg>
);
