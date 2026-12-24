import React, { useId, useState } from 'react';
import { LIMITS, makeTitle } from '../../../content/prayer';
import { DEFAULT_THANKS } from '../../../lib/prayerCore';
import { cheerTotal, formatDay, formatKey } from '../../../lib/prayers';
import { canShow, isHeld, isLive, prayedLine } from '../../../lib/prayerTeam';
import { AutoCheckBox, CrisisBox, DeleteButton, Icon } from './TeamParts';
import s from './PrayerTeam.module.css';

// '모든 기도'에서 누른 기도 하나 자세히 (확인할 것이 없는 기도).
// 열쇠를 잃어버린 분이 전화로 부탁하면: 대신 고치기 · 새 열쇠 드리기. 그 밖에 마무리하기 · 지우기.
// 현장에서 받아 팀이 적은 기도(by 'team')는 열쇠가 없어 감사 편지와 기간도 팀이 맡는다: 감사 편지 남기기 · 2주 더 기도하기.
// (홈페이지로 부탁하신 분이 전화로 부탁할 때도 쓴다)
// 기도 섬에 올리기 · 내리기: 부탁하신 분이 홈페이지 공개에 동의한 기도만 올릴 수 있다 (서로 되돌리는 단추).
// onAct(동작, 기도, 더 보낼 것) 은 서버 결과를 돌려준다 (실패하면 null).
const TITLE_MAX = 30;

// 글 고치기: '모든 기도'의 대신 고치기(전화로 부탁받았을 때) · 확인 카드의 글 고치기(섬을 띄우기 전에, ReviewCard).
// note: 맨 위 안내 · withTitle: 짧은 제목 칸도 (확인 카드에는 제목 칸이 따로 있어 뺀다)
const editNote = (p) => `${p.by === 'team' ? '적어 둔 기도를 고쳐요.' : '전화로 부탁받았을 때 대신 고쳐 드려요.'}${
    p.vis === 'public' ? ' 고친 글은 기도 섬에도 바로 바뀌어요.' : ''}`;
export const EditForm = ({ prayer: p, busy, onSave, onCancel, note = editNote(p), withTitle = true }) => {
    const byTeam = p.by === 'team';
    const [text, setText] = useState(p.text);
    const [asker, setAsker] = useState(p.asker || '');
    const [name, setName] = useState(p.name || '');
    const [title, setTitle] = useState(p.title);
    const [error, setError] = useState('');
    const ids = { text: useId(), asker: useId(), name: useId(), title: useId(), error: useId() };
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
            ...(byTeam ? { asker: asker.trim() } : {}),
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
            {byTeam && (
                <div className={s.field}>
                    <label className={s.label} htmlFor={ids.asker}>부탁하신 분 (중보기도팀만 봐요)</label>
                    <input id={ids.asker} className={s.input} type="text" value={asker} maxLength={LIMITS.name} autoComplete="off" onChange={(e) => setAsker(e.target.value)} />
                </div>
            )}
            {p.asked === 'public' && (
                <div className={s.field}>
                    <label className={s.label} htmlFor={ids.name}>{byTeam ? '홈페이지에 보일 이름 (비워 두면 이름 없이 보여요)' : '이름 (비워 두면 이름 없이 보여요)'}</label>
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

// 감사 편지 남기기: 부탁하신 분이 감사 소식을 알려 오셨을 때 팀이 대신 남긴다. 팀이 적은 감사 한 줄이라 확인 단계 없이 바로 보인다
const AnswerForm = ({ prayer: p, busy, onSave, onCancel }) => {
    const [note, setNote] = useState('');
    const noteId = useId();
    const helpId = useId();
    const shown = p.vis === 'public';
    return (
        <form className={s.panelBox} onSubmit={(e) => { e.preventDefault(); onSave(note.trim()); }}>
            <p className={s.panelText}>
                부탁하신 분이 감사 소식을 알려 오셨을 때 남겨요. 순서지의 ‘감사해요’로 옮겨 함께 감사 기도를 드려요.
                {shown && ' 기도 섬에도 감사 편지로 보여요.'}
            </p>
            <div className={s.field}>
                <label className={s.label} htmlFor={noteId}>감사 한 줄 (비워 두어도 돼요)</label>
                <textarea
                    id={noteId}
                    className={`${s.textarea} ${s.short}`}
                    value={note}
                    maxLength={LIMITS.note}
                    placeholder="예: 수술이 잘 끝나고 어제 퇴원하셨어요."
                    aria-describedby={helpId}
                    onChange={(e) => setNote(e.target.value)}
                />
                <p className={s.help} id={helpId}>
                    <span>{shown ? '기도 섬에도 보이는 글이에요. 올려도 되는지 여쭤봐 주세요.' : `비워 두면 ‘${DEFAULT_THANKS}’로 남겨요.`}</span>
                    <span className={s.count}>{note.length}/{LIMITS.note}</span>
                </p>
            </div>
            <div className={s.actions}>
                <button type="submit" className={`${s.btn} ${s.primary}`} disabled={busy}><Icon name="local_florist" />감사 편지 남기기</button>
                <button type="button" className={`${s.btn} ${s.ghost}`} disabled={busy} onClick={onCancel}>그만두기</button>
            </div>
        </form>
    );
};

const DetailCard = ({ prayer: p, today, busy = false, onAct }) => {
    // 'view' · 'edit' · 'answer' · 'rekey' · { key, count, first } (새 열쇠를 보여 주는 중: 이 창을 닫으면 다시 볼 수 없다)
    const [mode, setMode] = useState('view');
    const live = isLive(p, today);
    const held = isHeld(p);
    const byTeam = p.by === 'team';
    const noKey = byTeam && !p.keyed; // 현장에서 받아 아직 열쇠를 드린 적이 없는 기도
    const shownName = `${p.name || (byTeam ? '이름 없이' : '쓰지 않았어요')}${held && p.name ? ' (기도 섬에 올리면 보여요)' : ''}`;

    const facts = [
        byTeam ? ['부탁하신 분', p.asker ? `${p.asker} (중보기도팀만 봐요)` : '이름을 적지 않았어요'] : null,
        p.asked === 'public' ? [byTeam ? '보일 이름' : '이름', shownName] : null,
        ['보이는 곳', held ? '지금은 중보기도팀만 (부탁하신 분은 홈페이지 공개에 동의했어요)' : p.vis === 'team' ? '중보기도팀만' : '홈페이지 기도 섬'],
        p.status === 'open' ? ['기간', `${formatDay(p.until)}까지${live ? '' : ' (끝났어요)'}`] : null,
        p.vis === 'public'
            ? ['함께한 마음', `이웃 기도 ${p.count}번 · 마음 한마디 ${cheerTotal(p)}번${p.joy ? ` · 함께 기뻐함 ${p.joy}번` : ''}`]
            : null,
        ['화요 기도회', p.teamPrayedAt ? prayedLine(p.teamPrayedAt, today) : '아직 함께 기도하기 전이에요'],
        ['부탁한 날', `${formatDay(p.createdAt)}${byTeam ? ' (중보기도팀이 대신 적었어요)' : ''}`],
    ].filter(Boolean);

    let kindLine;
    if (p.status === 'answered') kindLine = <><Icon name="local_florist" />감사 편지가 왔어요 · {formatDay(p.answeredAt)}</>;
    else if (p.status === 'closed') kindLine = <><Icon name="inventory_2" />마무리했어요 · {formatDay(p.closedAt)}</>;
    else if (p.vis === 'team') kindLine = <><Icon name="group" />중보기도팀만 기도하는 기도</>;
    else kindLine = <><Icon name={live ? 'cottage' : 'event_available'} />{live ? '기도 섬에서 기도 중' : '기간이 끝난 기도'}</>;

    // 자동 검사가 표시한 글이 기도 섬에 있거나 올릴 수 있을 때 다시 알린다 (확인할 때 이미 읽은 글이어도)
    let checkTip = null;
    if (p.vis === 'public' && p.status === 'open') checkTip = '‘대신 고치기’로 고치거나 ‘기도 섬에서 내리기’를 고를 수 있어요.';
    else if (p.vis === 'public' && p.status === 'answered') checkTip = '‘기도 섬에서 내리기’를 고를 수 있어요.';
    else if (canShow(p)) checkTip = p.status === 'open' ? '기도 섬에 올리기 전에 ‘대신 고치기’로 고쳐 주세요.' : '';

    const save = async (fields) => {
        const done = await onAct('edit', p, fields);
        if (done) setMode('view');
    };
    const makeKey = async () => {
        const result = await onAct('rekey', p);
        if (result?.key) setMode({ key: result.key, count: result.count, first: noKey });
    };

    let panel = null;
    if (mode === 'edit') {
        panel = <EditForm prayer={p} busy={busy} onSave={save} onCancel={() => setMode('view')} />;
    } else if (mode === 'answer') {
        panel = <AnswerForm prayer={p} busy={busy} onSave={(note) => onAct('answer', p, { note })} onCancel={() => setMode('view')} />;
    } else if (mode === 'rekey') {
        panel = (
            <div className={s.panelBox}>
                <p className={s.panelText}>
                    {noKey
                        ? '직접 보고 싶어 하시면 열쇠를 만들어 드려요. 홈페이지 중보기도의 ‘내 기도’에서 이 기도를 직접 고치거나 감사 편지를 보내실 수 있어요.'
                        : '열쇠를 잃어버리신 분께 새 열쇠를 드려요. 이분이 예전 열쇠로 부탁한 기도가 모두 새 열쇠로 옮겨 가고, 예전 열쇠는 더는 쓸 수 없어요.'}
                </p>
                <div className={s.actions}>
                    <button type="button" className={`${s.btn} ${s.primary}`} disabled={busy} onClick={makeKey}>
                        <Icon name="key" />{noKey ? '열쇠 만들기' : '새 열쇠 만들기'}
                    </button>
                    <button type="button" className={`${s.btn} ${s.ghost}`} disabled={busy} onClick={() => setMode('view')}>그만두기</button>
                </div>
            </div>
        );
    } else if (mode !== 'view') {
        panel = (
            <div className={s.panelBox} role="status">
                <p className={s.panelText}>
                    {mode.first ? '이 기도의 열쇠예요. 천천히 불러 드리거나 종이에 적어 드리세요.' : '새 열쇠예요. 전화로 천천히 불러 드리세요.'}
                </p>
                <p className={s.key}>{formatKey(mode.key)}</p>
                <p className={s.hint}>
                    {mode.first
                        ? '홈페이지 중보기도 화면을 조금 내리면 아래에 ‘내\u00a0기도’\u2060가 나와요. 거기서 ‘불러오기’\u2060를 누르고 이 번호를 적으시면 돼요. 이 창을 닫으면 다시 볼 수 없어요.'
                        : `기도 ${mode.count}개가 새 열쇠로 옮겨 갔어요. 이 창을 닫으면 다시 볼 수 없어요. 예전 열쇠는 이제 쓸 수 없어요.`}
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
            {held && p.crisis && p.status !== 'closed' && <CrisisBox mode="held" phone={byTeam ? 'tell' : 'shown'} />}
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
                        {p.status === 'open' && (
                            <>
                                <button type="button" className={s.btn} disabled={busy} onClick={() => setMode('answer')}>
                                    <Icon name="local_florist" />감사 편지 남기기
                                </button>
                                <button type="button" className={s.btn} disabled={busy} onClick={() => onAct('extend', p)}>
                                    <Icon name="more_time" />2주 더 기도하기
                                </button>
                            </>
                        )}
                        {canShow(p) && (
                            <button type="button" className={s.btn} disabled={busy} onClick={() => onAct('show', p)}>
                                <Icon name="cottage" />기도 섬에 올리기
                            </button>
                        )}
                        {p.vis === 'public' && (p.status === 'open' || p.status === 'answered') && (
                            <button type="button" className={s.btn} disabled={busy} onClick={() => onAct('only', p)}>
                                기도 섬에서 내리기
                            </button>
                        )}
                        {p.status === 'open' && (
                            <button type="button" className={s.btn} disabled={busy} onClick={() => setMode('edit')}>
                                <Icon name="edit" />{byTeam ? '글 고치기' : '대신 고치기'}
                            </button>
                        )}
                        {/* 마무리한 기도는 '내 기도'에 보이지 않으니, 처음 열쇠를 만들어 드릴 일이 없다 */}
                        {!(noKey && p.status === 'closed') && (
                            <button type="button" className={s.btn} disabled={busy} onClick={() => setMode('rekey')}>
                                <Icon name="key" />{noKey ? '열쇠 만들어 드리기' : '새 열쇠 드리기'}
                            </button>
                        )}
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
