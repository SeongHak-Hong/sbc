import React, { useEffect, useState } from 'react';
import s from './PrayerTeam.module.css';

// 중보기도팀 화면에서 여러 곳이 같이 쓰는 작은 조각들

export const Icon = ({ name, className = '' }) => (
    <span className={`material-symbols-outlined ${s.ic} ${className}`} aria-hidden="true" translate="no">{name}</span>
);

// 많이 힘든 마음이 담긴 글 (부탁하신 분 화면에는 쓰는 동안 109 상담 전화가 안내된다: PrayerForm.jsx)
export const CrisisBox = ({ teamOnly = false }) => (
    <div className={s.crisis} role="note">
        <p className={s.crisisTitle}><Icon name="volunteer_activism" />많이 힘든 마음이 담긴 글이에요</p>
        <p className={s.crisisLine}>
            {teamOnly
                ? '함께 기도하기 전에 담당 목사님께 먼저 알려 주세요.'
                : '정원에 올리기 전에 담당 목사님께 먼저 알려 주세요. 이런 글은 ‘중보기도팀만 기도하기’를 권해요.'}
        </p>
        <p className={s.crisisLine}>부탁하신 분 화면에는 24시간 상담 전화(109)가 함께 안내되었어요.</p>
    </div>
);

// 지우기: 한 번 누르면 '한 번 더 누르면 지워져요'로 바뀌고, 4초 안에 다시 누르면 지운다
export const DeleteButton = ({ onConfirm, disabled }) => {
    const [armed, setArmed] = useState(false);
    useEffect(() => {
        if (!armed) return undefined;
        const timer = setTimeout(() => setArmed(false), 4000);
        return () => clearTimeout(timer);
    }, [armed]);
    return (
        <button
            type="button"
            className={`${s.btn} ${s.danger} ${armed ? s.armed : ''}`}
            disabled={disabled}
            onClick={() => (armed ? onConfirm() : setArmed(true))}
        >
            {armed ? '한 번 더 누르면 지워져요' : '지우기'}
        </button>
    );
};

// 고친 글의 한 조각: 빠진 말은 옅은 빨강에 줄, 새로 쓴 말은 노란색
export const DiffText = ({ runs }) => runs.map((run, i) => {
    if (run.k === 'del') return <del key={i} className={s.del}>{run.t}</del>;
    if (run.k === 'add') return <mark key={i} className={s.add}>{run.t}</mark>;
    return <React.Fragment key={i}>{run.t}</React.Fragment>;
});
