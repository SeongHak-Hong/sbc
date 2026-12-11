import React, { useId, useState } from 'react';
import { makeTitle } from '../../../content/prayer';
import { DEFAULT_THANKS } from '../../../lib/prayerCore';
import { formatDay } from '../../../lib/prayers';
import { clockOf, isHeld, reviewKind, whenDay, wordDiff } from '../../../lib/prayerTeam';
import { EditForm } from './DetailCard';
import { AutoCheckBox, CrisisBox, DeleteButton, DiffText, Icon } from './TeamParts';
import s from './PrayerTeam.module.css';

// 확인할 기도 한 장: 새로 온 기도 · 고친 글 · 감사 한 줄.
// 많이 힘든 마음이 담긴 글은 공개로 부탁해도 서버가 팀만 보기로 받아 둔다(held): '순서지에 넣기'가 먼저, '정원에도 심기'는 팀이 고른다.
// 자동 검사(낱말 목록 + OpenAI)가 표시한 글은 그 까닭을 위에 알린다. 새로 온 기도는 심기 전에 '글 고치기'로 전화번호 같은 것을 지울 수 있다.
// onAct(동작, 기도, { title }) 은 서버에 보내고 끝날 때까지 기다린다 (그동안 busy).
// more: 뒤에 확인할 기도가 더 있으면 '나중에 보기'를 둔다. showTitle: '모든 기도'에서 열었을 때 제목도 보인다.
const TITLE_MAX = 30;
// 자동 검사가 표시한 글(연락처 · 욕설 등. 많이 힘든 마음은 CrisisBox 가 따로)은 정원에 올리는 단추를 앞세우지 않는다 (먼저 읽고 정하도록)
const hasCheckFlags = (flags) => Boolean(flags?.some((flag) => flag !== 'crisis'));

const ReviewCard = ({ prayer: p, today, more = false, showTitle = false, busy = false, flat = false, onAct }) => {
    const kind = reviewKind(p);
    const [title, setTitle] = useState(p.title);
    const [editing, setEditing] = useState(false);
    const titleId = useId();
    const helpId = useId();
    const act = (name) => onAct(name, p, { title: title.trim() || undefined });
    // 정원에 심기 전에 글 고치기: 짧은 제목을 손대지 않았으면 고친 글로 다시 만든다
    const saveText = async (fields) => {
        if (!(await onAct('edit', p, fields))) return;
        if (title === p.title && p.title === makeTitle(p.text)) setTitle(makeTitle(fields.text));
        setEditing(false);
    };

    const later = more ? (
        <button type="button" className={`${s.btn} ${s.ghost}`} disabled={busy} onClick={() => act('later')}>
            나중에 보기
        </button>
    ) : null;

    let body;
    let actions;
    let quiet = later;
    if (kind === 'new') {
        const teamOnly = p.vis === 'team';
        const held = isHeld(p);
        const plant = (
            <button key="approve" type="button" className={`${s.btn} ${p.crisis || hasCheckFlags(p.flags) ? '' : s.primary}`} disabled={busy} onClick={() => act('approve')}>
                <Icon name="potted_plant" />정원에 심기
            </button>
        );
        const only = (
            <button key="only" type="button" className={`${s.btn} ${p.crisis ? s.primary : ''}`} disabled={busy} onClick={() => act('only')}>
                중보기도팀만 기도하기
            </button>
        );
        // 자동 검사 상자에 붙일 할 일 (팀에게만 부탁한 글은 정원에 오르지 않으니 붙이지 않는다)
        let checkTip = '';
        if (held) checkTip = '정원에도 심으려면 ‘글 고치기’로 먼저 고쳐 주세요.';
        else if (!teamOnly) checkTip = '‘글 고치기’로 고친 뒤 심거나, ‘중보기도팀만 기도하기’를 골라 주세요.';
        body = (
            <>
                {p.crisis && <CrisisBox mode={held ? 'held' : teamOnly ? 'team' : 'public'} />}
                <AutoCheckBox flags={p.flags} tip={checkTip} />
                {editing ? (
                    <EditForm
                        prayer={p}
                        busy={busy}
                        withTitle={false}
                        note="정원에 심기 전에 글을 고쳐요. 전화번호나 다른 분 이름처럼 올리기 어려운 말을 지워 주세요."
                        onSave={saveText}
                        onCancel={() => setEditing(false)}
                    />
                ) : (
                    <p className={s.ptext}>{p.text}</p>
                )}
                <dl className={s.facts}>
                    {(!teamOnly || held) && (
                        <div><dt>이름</dt><dd>{p.name || '쓰지 않았어요'}{held && p.name ? ' (정원에 심으면 보여요)' : ''}</dd></div>
                    )}
                    <div>
                        <dt>보이는 곳</dt>
                        <dd>
                            {held
                                ? '지금은 중보기도팀만 (부탁하신 분은 홈페이지 공개에 동의했어요)'
                                : teamOnly ? '중보기도팀만 (부탁하신 분이 골랐어요)' : '홈페이지 기도 정원 (공개에 동의했어요)'}
                        </dd>
                    </div>
                    <div><dt>기간</dt><dd>{formatDay(p.until)}까지</dd></div>
                </dl>
                <div className={s.field}>
                    <label className={s.label} htmlFor={titleId}>{teamOnly ? '순서지에 보일 짧은 제목' : '정원에 보일 짧은 제목'}</label>
                    <input
                        id={titleId}
                        className={s.input}
                        type="text"
                        value={title}
                        maxLength={TITLE_MAX}
                        enterKeyHint="done"
                        aria-describedby={helpId}
                        onChange={(e) => setTitle(e.target.value)}
                    />
                    <p className={s.help} id={helpId}>
                        <span>글에서 저절로 만들었어요. 고쳐도 돼요.</span>
                        <span className={s.count}>{title.length}/{TITLE_MAX}</span>
                    </p>
                </div>
            </>
        );
        if (held) {
            actions = (
                <>
                    <button type="button" className={`${s.btn} ${s.primary}`} disabled={busy} onClick={() => act('approve')}>
                        <Icon name="checklist" />순서지에 넣기
                    </button>
                    <button type="button" className={s.btn} disabled={busy} onClick={() => act('show')}>
                        <Icon name="potted_plant" />정원에도 심기
                    </button>
                </>
            );
        } else if (teamOnly) {
            actions = (
                <button type="button" className={`${s.btn} ${s.primary}`} disabled={busy} onClick={() => act('approve')}>
                    <Icon name="checklist" />순서지에 넣기
                </button>
            );
        } else {
            // 많이 힘든 마음이 담긴 글은 '중보기도팀만 기도하기'를 먼저 권한다
            actions = p.crisis ? [only, plant] : [plant, only];
        }
        quiet = (
            <>
                {later}
                {!editing && (
                    <button type="button" className={`${s.btn} ${s.ghost}`} disabled={busy} onClick={() => setEditing(true)}>
                        <Icon name="edit" />글 고치기
                    </button>
                )}
                <DeleteButton disabled={busy} onConfirm={() => act('remove')} />
            </>
        );
        // 글을 고치는 동안에는 심기 · 넣기 단추를 숨긴다 (고친 글을 저장하거나 그만둔 뒤에 고른다)
        if (editing) actions = null;
    } else if (kind === 'edit') {
        const diff = wordDiff(p.text, p.pendingEdit.text);
        const oldName = p.name ?? null;
        const newName = p.pendingEdit.name ?? null;
        body = (
            <>
                {p.vis === 'public' && p.editFlags?.includes('crisis') && <CrisisBox mode="change" />}
                <AutoCheckBox flags={p.editFlags} tip={p.vis === 'public' ? '‘지금 글 그대로 두기’를 고르면 정원에는 예전 글이 그대로 있어요.' : ''} />
                <h3 className={s.ptitle}>{p.title}</h3>
                <p className={s.lab}>{p.vis === 'team' ? '지금 글' : '지금 정원에 있는 글'}</p>
                <p className={`${s.ptext} ${s.was}`}><DiffText runs={diff.was} /></p>
                <p className={s.lab}>새로 고친 글</p>
                <p className={`${s.ptext} ${s.now}`}><DiffText runs={diff.now} /></p>
                {p.vis === 'public' && oldName !== newName && (
                    <p className={s.hint}>이름도 바꿨어요: {oldName || '쓰지 않음'} → {newName || '쓰지 않음'}</p>
                )}
                <p className={s.hint}>새로 쓴 말은 노란색, 빠진 말은 옅은 빨간색으로 칠해 두었어요.</p>
            </>
        );
        actions = (
            <>
                <button type="button" className={`${s.btn} ${hasCheckFlags(p.editFlags) ? '' : s.primary}`} disabled={busy} onClick={() => act('apply-edit')}>고친 글로 바꾸기</button>
                <button type="button" className={s.btn} disabled={busy} onClick={() => act('drop-edit')}>지금 글 그대로 두기</button>
            </>
        );
    } else {
        body = (
            <>
                {p.vis === 'public' && p.noteFlags?.includes('crisis') && <CrisisBox mode="change" phone={false} />}
                <AutoCheckBox flags={p.noteFlags} tip="‘기본 인사만 두기’를 고르면 감사 한 줄은 정원에 보이지 않아요." />
                <h3 className={s.ptitle}>{p.title}</h3>
                <p className={s.quote}>{p.pendingNote}</p>
                <p className={s.hint}>확인하기 전까지 정원에는 기본 인사 ‘{DEFAULT_THANKS}’가 보여요.</p>
            </>
        );
        actions = (
            <>
                <button type="button" className={`${s.btn} ${hasCheckFlags(p.noteFlags) ? '' : s.primary}`} disabled={busy} onClick={() => act('apply-note')}>감사 한 줄도 보이기</button>
                <button type="button" className={s.btn} disabled={busy} onClick={() => act('drop-note')}>기본 인사만 두기</button>
            </>
        );
    }

    const kindLine = {
        new: <><Icon name="potted_plant" />{`새로 온 기도 · ${whenDay(p.createdAt, today)} ${clockOf(p.createdMs)}`.trim()}</>,
        edit: <><Icon name="edit_note" />고친 글 · {p.vis === 'team' ? '중보기도팀만 기도하는 기도' : '정원에 있는 기도'}</>,
        note: <><Icon name="local_florist" />감사 한 줄 · 응답을 알려 왔어요</>,
    }[kind];

    return (
        <article className={`${s.card} ${flat ? s.flat : ''}`} aria-busy={busy}>
            <p className={s.kind}>{kindLine}</p>
            {showTitle && kind === 'new' && <h3 className={s.ptitle}>{p.title}</h3>}
            {body}
            {actions && <div className={s.actions}>{actions}</div>}
            {quiet && <div className={s.quiet}>{quiet}</div>}
        </article>
    );
};

export default ReviewCard;
