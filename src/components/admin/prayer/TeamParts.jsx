import React, { useEffect, useState } from 'react';
import { isLive } from '../../../lib/prayerTeam';
import s from './PrayerTeam.module.css';

// 중보기도팀 화면에서 여러 곳이 같이 쓰는 작은 조각들

export const Icon = ({ name, className = '' }) => (
    <span className={`material-symbols-outlined ${s.ic} ${className}`} aria-hidden="true" translate="no">{name}</span>
);

// 줄 앞의 작은 그림: 지금 어떤 기도인지 한눈에. 새로 온 편지 · 기도 섬에 떠 있음(집) · 중보기도팀만 · 감사 편지(꽃) · 마무리 · 기간 끝남
const stateIcon = (p, today) => {
    if (p.status === 'pending') return 'mail';
    if (p.pendingEdit) return 'edit_note';
    if (p.status === 'answered') return 'local_florist';
    if (p.status === 'closed') return 'inventory_2';
    if (!isLive(p, today)) return 'event_available';
    return p.vis === 'team' ? 'group' : 'cottage';
};
export const StateMark = ({ prayer, today, icon }) => {
    const name = icon || stateIcon(prayer, today);
    return <span className={s.stateIcon} data-kind={name}><Icon name={name} /></span>;
};

// 많이 힘든 마음이 담긴 글 (부탁하신 분 화면에는 쓰는 동안 109 상담 전화가 안내된다: PrayerForm.jsx)
// mode: 'team' 부탁하신 분이 팀에게만 부탁 · 'held' 공개로 부탁했지만 서버가 팀만 보기로 받아 둠
//       · 'change' 기도 섬에 있는 기도의 고친 글 · 감사 한 줄 (바꾸면 섬이 내려간다) · 'public' 예전 기도(공개 그대로)
//       · 'write' 현장에서 받은 기도를 공개로 적는 동안 (저장하면 팀만 보기로 받아 둔다)
// phone: 'shown' 부탁하신 분 화면에 109 안내가 나갔다 · 'tell' 현장에서 받아 안내가 나가지 않았으니 팀이 알려 드린다
//        · false 안내 말을 뺀다 (감사 한 줄을 적는 칸에는 안내가 없다)
const CRISIS_LINES = {
    team: ['함께 기도하기 전에 담당 목사님께 먼저 알려 주세요.'],
    held: [
        '그래서 섬을 띄우지 않고 중보기도팀만 보도록 받아 두었어요. 함께 기도하기 전에 담당 목사님께 먼저 알려 주세요.',
        '부탁하신 분은 홈페이지에 올리는 데 동의했어요. 기도 섬에 올릴지는 팀이 살펴보고 정해 주세요.',
    ],
    change: [
        '이 글로 바꾸면 기도 섬에서 내려가고 중보기도팀만 보게 돼요. 담당 목사님께 먼저 알려 주세요.',
        '기도 섬에 다시 올릴지는 ‘모든 기도’에서 이 기도를 눌러 정할 수 있어요.',
    ],
    public: ['섬을 띄우기 전에 담당 목사님께 먼저 알려 주세요. 이런 글은 ‘중보기도팀만 기도하기’를 권해요.'],
    write: [
        '함께 기도하기 전에 담당 목사님께 먼저 알려 주세요.',
        '저장하면 섬을 띄우지 않고 중보기도팀만 보도록 받아 둬요. 올릴지는 살펴본 뒤 ‘모든 기도’에서 정할 수 있어요.',
    ],
};
const PHONE_LINES = {
    shown: '부탁하신 분 화면에는 24시간 상담 전화(109)가 함께 안내되었어요.',
    tell: '부탁하신 분께 24시간 상담 전화(109)도 꼭 알려 주세요.',
};
export const CrisisBox = ({ mode = 'team', phone = 'shown' }) => (
    <div className={s.crisis} role="note">
        <p className={s.crisisTitle}><Icon name="volunteer_activism" />많이 힘든 마음이 담긴 글이에요</p>
        {(CRISIS_LINES[mode] ?? CRISIS_LINES.team).map((line) => (
            <p key={line} className={s.crisisLine}>{line}</p>
        ))}
        {PHONE_LINES[phone] && <p className={s.crisisLine}>{PHONE_LINES[phone]}</p>}
    </div>
);

// 자동 검사(src/lib/prayerCheck.js: 낱말 목록 + OpenAI)가 표시한 글. 많이 힘든 마음(crisis)은 CrisisBox 가 따로 알린다.
// tip: 이 카드에서 할 수 있는 일 (없으면 빼고)
const CHECK_LINES = {
    harm: '남을 해치거나 위협하는 말이 있을 수 있어요.',
    sexual: '성적인 내용이 있을 수 있어요.',
    swear: '욕설로 보이는 말이 있어요.',
    contact: '전화번호·계좌번호·링크 같은 연락처가 보여요.',
    ad: '광고로 보이는 말이 있어요.',
};
export const AutoCheckBox = ({ flags, tip = '' }) => {
    const shown = (flags ?? []).filter((flag) => CHECK_LINES[flag]);
    if (!shown.length) return null;
    return (
        <div className={s.auto} role="note">
            <p className={s.autoTitle}><Icon name="flag" />자동 검사가 표시한 글이에요</p>
            <ul className={s.autoList}>
                {shown.map((flag) => <li key={flag}>{CHECK_LINES[flag]}</li>)}
            </ul>
            <p className={s.autoLine}>{tip && `${tip} `}자동 검사는 틀릴 수 있어요. 읽어 보고 정해 주세요.</p>
        </div>
    );
};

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
