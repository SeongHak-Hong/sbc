import React, { useId, useState } from 'react';
import { LIMITS, makeTitle } from '../../../content/prayer';
import { cheerTotal, formatDay, formatKey } from '../../../lib/prayers';
import { canShow, isHeld, isLive, prayedLine } from '../../../lib/prayerTeam';
import { AutoCheckBox, CrisisBox, DeleteButton, Icon } from './TeamParts';
import s from './PrayerTeam.module.css';

// '모든 기도'에서 누른 기도 하나 자세히 (확인할 것이 없는 기도).
// 열쇠를 잃어버린 분이 전화로 부탁하면: 대신 고치기 · 새 열쇠 드리기. 그 밖에 마무리하기 · 지우기.
// 정원에 올리기 · 내리기: 부탁하신 분이 홈페이지 공개에 동의한 기도만 올릴 수 있다 (서로 되돌리는 단추).
// onAct(동작, 기도, 더 보낼 것) 은 서버 결과를 돌려준다 (실패하면 null).
const TITLE_MAX = 30;

// 글 고치기: '모든 기도'의 대신 고치기(전화로 부탁받았을 때) · 확인 카드의 글 고치기(정원에 심기 전에, ReviewCard).
// note: 맨 위 안내 · withTitle: 짧은 제목 칸도 (확인 카드에는 제목 칸이 따로 있어 뺀다)
const PHONE_NOTE = '전화로 부탁받았을 때 대신 고쳐 드려요. 고친 글은 정원에도 바로 바뀌어요.';
export const EditForm = ({ prayer: p, busy, onSave, onCancel, note = PHONE_NOTE, withTitle = true }) => {
    const [text, setText] = useState(p.text);
    const [name, setName] = useState(p.name || '');
    const [title, setTitle] = useState(p.title);
    const [error, setError] = useState('');
    const ids = { text: useId(), name: useId(), title: useId(), error: useId() };
    const save = () => {
        const clean = text.trim();
        if (clean.length < 2) {
            setError('기도 글을 두 글자 이상 적어 주세요.');
            return;
        }
        setError('');
        onSave({
            text: clean,
            ...(withTitle ? { title: title.trim() || makeTitle(clean) } : {}),
            ...(p.asked === 'public' ? { name: name.trim() } : {}),
        });
    };
    return (
        <form className={s.panelBox} onSubmit={(e) => { e.preventDefault(); save(); }}>
            <p className={s.panelText}>{note}</p>
            <div className={s.field}>
                <label className={s.label} htmlFor={ids.text}>기도 글</label>
                <textarea
                    id={ids.text}
                    className={s.textarea}
                    value={text}
                    maxLength={LIMITS.text}
                    aria-describedby={error ? ids.error : undefined}
                    aria-invalid={Boolean(error) || undefined}
                    onChange={(e) => setText(e.target.value)}
                />
                <p className={s.help}><span>{LIMITS.text}자까지 적을 수 있어요.</span><span className={s.count}>{text.length}/{LIMITS.text}</span></p>
            </div>
            {p.asked === 'public' && (
                <div className={s.field}>
                    <label className={s.label} htmlFor={ids.name}>이름 (비워 두면 이름 없이 보여요)</label>
                    <input id={ids.name} className={s.input} type="text" value={name} maxLength={LIMITS.name} onChange={(e) => setName(e.target.value)} />
                </div>
            )}
            {withTitle && (
                <div className={s.field}>
                    <label className={s.label} htmlFor={ids.title}>짧은 제목</label>
                    <input id={ids.title} className={s.input} type="text" value={title} maxLength={TITLE_MAX} enterKeyHint="done" onChange={(e) => setTitle(e.target.value)} />
                </div>
            )}
            {error && <p className={s.error} id={ids.error} role="alert">{error}</p>}
            <div className={s.actions}>
                <button type="submit" className={`${s.btn} ${s.primary}`} disabled={busy}>고친 것 저장</button>
                <button type="button" className={`${s.btn} ${s.ghost}`} disabled={busy} onClick={onCancel}>그만두기</button>
            </div>
        </form>
    );
};

const DetailCard = ({ prayer: p, today, busy = false, onAct }) => {
    // 'view' · 'edit' · 'rekey' · { key, count } (새 열쇠를 보여 주는 중: 이 창을 닫으면 다시 볼 수 없다)
    const [mode, setMode] = useState('view');
    const live = isLive(p, today);
    const held = isHeld(p);

    const facts = [
        p.asked === 'public' ? ['이름', `${p.name || '쓰지 않았어요'}${held && p.name ? ' (정원에 올리면 보여요)' : ''}`] : null,
        ['보이는 곳', held ? '지금은 중보기도팀만 (부탁하신 분은 홈페이지 공개에 동의했어요)' : p.vis === 'team' ? '중보기도팀만' : '홈페이지 기도 정원'],
        p.status === 'open' ? ['기간', `${formatDay(p.until)}까지${live ? '' : ' (끝났어요)'}`] : null,
        p.vis === 'public'
            ? ['함께한 마음', `물 ${p.count}번 · 마음 한마디 ${cheerTotal(p)}번${p.joy ? ` · 함께 기뻐함 ${p.joy}번` : ''}`]
            : null,
        ['화요 기도회', p.teamPrayedAt ? prayedLine(p.teamPrayedAt, today) : '아직 함께 기도하기 전이에요'],
        ['부탁한 날', formatDay(p.createdAt)],
    ].filter(Boolean);

    let kindLine;
    if (p.status === 'answered') kindLine = <><Icon name="local_florist" />응답됐어요 · {formatDay(p.answeredAt)}</>;
    else if (p.status === 'closed') kindLine = <><Icon name="inventory_2" />마무리했어요 · {formatDay(p.closedAt)}</>;
    else if (p.vis === 'team') kindLine = <><Icon name="potted_plant" />중보기도팀만 기도하는 기도</>;
    else kindLine = <><Icon name="potted_plant" />{live ? '정원에서 기도 중' : '기간이 끝난 기도'}</>;

    // 자동 검사가 표시한 글이 정원에 있거나 올릴 수 있을 때 다시 알린다 (확인할 때 이미 읽은 글이어도)
    let checkTip = null;
    if (p.vis === 'public' && p.status === 'open') checkTip = '‘대신 고치기’로 고치거나 ‘정원에서 내리기’를 고를 수 있어요.';
    else if (p.vis === 'public' && p.status === 'answered') checkTip = '‘정원에서 내리기’를 고를 수 있어요.';
    else if (canShow(p)) checkTip = p.status === 'open' ? '정원에 올리기 전에 ‘대신 고치기’로 고쳐 주세요.' : '';

    const save = async (fields) => {
        const done = await onAct('edit', p, fields);
        if (done) setMode('view');
    };
    const makeKey = async () => {
        const result = await onAct('rekey', p);
        if (result?.key) setMode({ key: result.key, count: result.count });
    };

    let panel = null;
    if (mode === 'edit') {
        panel = <EditForm prayer={p} busy={busy} onSave={save} onCancel={() => setMode('view')} />;
    } else if (mode === 'rekey') {
        panel = (
            <div className={s.panelBox}>
                <p className={s.panelText}>
                    열쇠를 잃어버리신 분께 새 열쇠를 드려요. 이분이 예전 열쇠로 부탁한 기도가 모두 새 열쇠로 옮겨 가고, 예전 열쇠는 더는 쓸 수 없어요.
                </p>
                <div className={s.actions}>
                    <button type="button" className={`${s.btn} ${s.primary}`} disabled={busy} onClick={makeKey}>
                        <Icon name="key" />새 열쇠 만들기
                    </button>
                    <button type="button" className={`${s.btn} ${s.ghost}`} disabled={busy} onClick={() => setMode('view')}>그만두기</button>
                </div>
            </div>
        );
    } else if (mode !== 'view') {
        panel = (
            <div className={s.panelBox} role="status">
                <p className={s.panelText}>새 열쇠예요. 전화로 천천히 불러 드리세요.</p>
                <p className={s.key}>{formatKey(mode.key)}</p>
                <p className={s.hint}>
                    기도 {mode.count}개가 새 열쇠로 옮겨 갔어요. 이 창을 닫으면 다시 볼 수 없어요. 예전 열쇠는 이제 쓸 수 없어요.
                </p>
                <div className={s.actions}>
                    <button type="button" className={`${s.btn} ${s.primary}`} onClick={() => { setMode('view'); onAct('rekey-done', p); }}>
                        다 불러 드렸어요
                    </button>
                </div>
            </div>
        );
    }

    return (
        <article className={`${s.card} ${s.flat}`} aria-busy={busy}>
            <p className={s.kind}>{kindLine}</p>
            {held && p.crisis && p.status !== 'closed' && <CrisisBox mode="held" />}
            {checkTip !== null && <AutoCheckBox flags={p.flags} tip={checkTip} />}
            <h3 className={s.ptitle}>{p.title}</h3>
            <p className={s.ptext}>{p.text}</p>
            {p.status === 'answered' && p.answerNote && (
                <>
                    <p className={s.lab}>감사 한 줄</p>
                    <p className={s.quote}>{p.answerNote}</p>
                </>
            )}
            <dl className={s.facts}>
                {facts.map(([term, value]) => (
                    <div key={term}><dt>{term}</dt><dd>{value}</dd></div>
                ))}
            </dl>
            {panel}
            {mode === 'view' && (
                <>
                    <div className={s.actions}>
                        {canShow(p) && (
                            <button type="button" className={s.btn} disabled={busy} onClick={() => onAct('show', p)}>
                                <Icon name="potted_plant" />정원에 올리기
                            </button>
                        )}
                        {p.vis === 'public' && (p.status === 'open' || p.status === 'answered') && (
                            <button type="button" className={s.btn} disabled={busy} onClick={() => onAct('only', p)}>
                                정원에서 내리기
                            </button>
                        )}
                        {p.status === 'open' && (
                            <button type="button" className={s.btn} disabled={busy} onClick={() => setMode('edit')}>
                                <Icon name="edit" />대신 고치기
                            </button>
                        )}
                        <button type="button" className={s.btn} disabled={busy} onClick={() => setMode('rekey')}>
                            <Icon name="key" />새 열쇠 드리기
                        </button>
                        {p.status !== 'closed' && (
                            <button type="button" className={s.btn} disabled={busy} onClick={() => onAct('close', p)}>마무리하기</button>
                        )}
                    </div>
                    <div className={s.quiet}>
                        <DeleteButton disabled={busy} onConfirm={() => onAct('remove', p)} />
                    </div>
                </>
            )}
        </article>
    );
};

export default DetailCard;
