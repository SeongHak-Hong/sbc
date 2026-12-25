import React, { useEffect, useId, useRef, useState } from 'react';
import { CHURCH_TEL, CRISIS, CRISIS_TEL, DEFAULT_PERIOD, LIMITS, PERIODS } from '../../content/prayer';
import { KEEP_DAYS } from '../../lib/prayerCore';
import { aiCheckOn } from '../../lib/prayerCheck';
import { useDraft } from './drafts';
import risingIsle from './island/models/isle-rising.webp';
import { CheckIcon } from './PrayerArt';
import ui from './PrayerUI.module.css';

// 기도 부탁하기 · 기도 고치기 · 보낸 뒤 화면 (시트 안).
// 고르는 칸은 진짜 radio · checkbox (키보드 화살표·화면 낭독기 그대로), 모양만 알약·카드로 그린다.
// 연락처는 받지 않는다. 이름은 '이름 보이기'를 고른 분이 적은 글자만 보인다.
// 동의는 둘: 홈페이지에 올리는 데(공개를 고른 경우) · 민감한 내용 처리에(늘, 다른 동의와 따로). 서버도 같은 것을 확인한다.

const VIS_OPTIONS = [
    { id: 'public', title: '교회 식구들과 함께', text: '이 페이지에 올라가요. 홈페이지는 누구나 볼 수 있어요.' },
    { id: 'team', title: '중보기도팀에게만', text: '홈페이지에는 올리지 않고, 중보기도팀만 읽고 기도해요.' },
];

// 많이 힘든 마음이 보이는 글: 109 상담 전화와 교회 전화 (보내기 전 · 보낸 뒤 · 고친 뒤 PrayerDetail)
export const CrisisBox = ({ className = '' }) => (
    <div className={`${ui.crisis} ${className}`}>
        <p>많이 힘드시죠. 혼자 견디지 않으셔도 돼요. 지금 바로 이야기 나눌 수 있는 곳이 있어요.</p>
        <div className={ui.actions}>
            <a className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`} href={CRISIS_TEL.href}>{CRISIS_TEL.label}</a>
            <a className={`${ui.btn} ${ui.btnSecondary} ${ui.btnBlock}`} href={CHURCH_TEL.href}>교회에 전화하기</a>
        </div>
    </div>
);

// 창이 닫혔다가 다시 열렸을 때: 쓰던 글이 남아 있다고 알려 주고, 바라면 처음부터 쓰게 한다
const KeptNote = ({ children, action, onReset }) => (
    <p className={ui.kept}>
        <span>{children}</span>
        <button type="button" className={ui.link} onClick={onReset}>{action}</button>
    </p>
);

const TextField = ({ ref, label, value, onChange, placeholder }) => {
    const id = useId();
    return (
        <div className={ui.field}>
            <label className={ui.label} htmlFor={id}>{label}</label>
            <textarea
                ref={ref}
                id={id}
                className={ui.textarea}
                maxLength={LIMITS.text}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                aria-describedby={`${id}-help`}
            />
            <div className={ui.row} id={`${id}-help`}>
                <span>다른 분을 위한 기도라면 그분 이름은 빼고 적어 주세요.</span>
                <span className={ui.counter}>{value.length} / {LIMITS.text}</span>
            </div>
            <div aria-live="polite">{CRISIS.test(value) && <CrisisBox />}</div>
        </div>
    );
};

const NameField = ({ anon, name, onAnon, onName }) => {
    const group = useId();
    const inputRef = useRef(null);
    const chosen = useRef(false);
    useEffect(() => {
        if (chosen.current && !anon) inputRef.current?.focus();
    }, [anon]);
    const pick = (next) => {
        chosen.current = true;
        onAnon(next);
    };
    return (
        <fieldset className={ui.field}>
            <legend className={ui.label}>이름은 어떻게 보일까요?</legend>
            <div className={ui.seg}>
                <label className={ui.segOption}>
                    <input type="radio" className={ui.srInput} name={`${group}-anon`} checked={anon} onChange={() => pick(true)} />
                    이름 없이
                </label>
                <label className={ui.segOption}>
                    <input type="radio" className={ui.srInput} name={`${group}-anon`} checked={!anon} onChange={() => pick(false)} />
                    이름 보이기
                </label>
            </div>
            {!anon && (
                <input
                    ref={inputRef}
                    className={ui.input}
                    type="text"
                    maxLength={LIMITS.name}
                    value={name}
                    onChange={(e) => onName(e.target.value)}
                    placeholder="예: 홍길동 집사, 은혜 엄마"
                    aria-label="보일 이름"
                    autoComplete="off"
                />
            )}
        </fieldset>
    );
};

const NEW = { text: '', vis: 'public', anon: true, name: '', period: DEFAULT_PERIOD };
const wrote = ({ text, name }) => Boolean(text.trim() || name.trim());

export const PrayerRequestForm = ({ titleId, busy, onSubmit }) => {
    const group = useId();
    const textRef = useRef(null);
    const { draft, put, found, reset } = useDraft('ask', NEW, wrote);
    const { text, vis, anon, name, period } = draft;
    // 동의는 남겨 두지 않는다: 보내는 분이 그때 직접 누른다
    const [consent, setConsent] = useState(false);
    const [sensitive, setSensitive] = useState(false);
    const [website, setWebsite] = useState('');
    const sensitiveNoteId = useId();
    const isPublic = vis === 'public';
    const textOk = text.trim().length >= 2;
    const valid = textOk && (!isPublic || consent) && sensitive;
    // 아직 체크하지 않은 동의 (보내기 단추 아래에 알려 준다)
    const missing = [isPublic && !consent ? '홈페이지에 올리는 데' : null, !sensitive ? '민감한 내용 처리에' : null].filter(Boolean);

    const submit = (e) => {
        e.preventDefault();
        if (!valid || busy) return;
        onSubmit({
            text: text.trim(),
            vis,
            name: isPublic && !anon ? name.trim() : '',
            period,
            consent: isPublic ? consent : false,
            sensitive,
            website,
        });
    };

    return (
        <form className={ui.body} onSubmit={submit} noValidate>
            <h2 id={titleId} className={`${ui.title} ${ui.titlePad}`}>기도 부탁하기</h2>
            <p className={ui.lead}>적어 주신 기도 제목은 중보기도팀이 먼저 읽고 함께 기도해요.</p>
            {found && (
                <KeptNote
                    action="지우고 새로 쓰기"
                    onReset={() => {
                        reset();
                        textRef.current?.focus();
                    }}
                >
                    쓰던 글이 남아 있어요.
                </KeptNote>
            )}

            <TextField
                ref={textRef}
                label="어떤 기도가 필요하세요?"
                value={text}
                onChange={(next) => put({ text: next })}
                placeholder="예: 다음 주 어머니 수술이 잘 끝나도록 기도해 주세요."
            />

            <fieldset className={ui.field}>
                <legend className={ui.label}>누구와 함께 기도할까요?</legend>
                {VIS_OPTIONS.map((option) => (
                    <label key={option.id} className={ui.choice}>
                        <input
                            type="radio"
                            className={ui.srInput}
                            name={`${group}-vis`}
                            checked={vis === option.id}
                            onChange={() => put({ vis: option.id })}
                        />
                        <span className={ui.choiceMark} aria-hidden="true" />
                        <span className={ui.choiceTitle}>{option.title}</span>
                        <span className={ui.choiceText}>{option.text}</span>
                    </label>
                ))}
            </fieldset>

            {isPublic && <NameField anon={anon} name={name} onAnon={(next) => put({ anon: next })} onName={(next) => put({ name: next })} />}

            <fieldset className={ui.field}>
                <legend className={ui.label}>얼마 동안 기도할까요?</legend>
                <div className={ui.periods}>
                    {PERIODS.map((option) => (
                        <label key={option.id} className={ui.segOption}>
                            <input
                                type="radio"
                                className={ui.srInput}
                                name={`${group}-period`}
                                checked={period === option.id}
                                onChange={() => put({ period: option.id })}
                            />
                            {option.label}
                        </label>
                    ))}
                </div>
            </fieldset>

            <div className={`${ui.field} ${ui.consents}`}>
                {isPublic && (
                    <label className={ui.consent}>
                        <input type="checkbox" className={ui.srInput} checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                        <span className={ui.consentBox} aria-hidden="true"><CheckIcon /></span>
                        <span>
                            <span className={ui.consentTitle}>홈페이지에 올리는 데 동의해요</span>
                            <span className={ui.consentText}>누구나 볼 수 있어요. ‘내 기도’에서 언제든 내릴 수 있어요.</span>
                        </span>
                    </label>
                )}
                {/* 민감한 내용 처리 동의: 다른 동의와 따로 받는다 (쓰는 곳 · 받는 것 · 두는 기간 · 동의하지 않을 때) */}
                <div>
                    <label className={ui.consent}>
                        <input
                            type="checkbox"
                            className={ui.srInput}
                            checked={sensitive}
                            onChange={(e) => setSensitive(e.target.checked)}
                            aria-describedby={sensitiveNoteId}
                        />
                        <span className={ui.consentBox} aria-hidden="true"><CheckIcon /></span>
                        <span>
                            <span className={ui.consentTitle}>민감한 내용 처리에 동의해요</span>
                            <span className={ui.consentText}>
                                기도 제목에 담긴 건강·신앙 같은 내용은 중보기도에만 쓰고, 기도가 끝나고 {KEEP_DAYS}일 뒤 지워요.
                                중보기도팀이 먼저 살필 글을 고르려고, {aiCheckOn() ? '' : '2027년 1월 1일부터 '}보낸 글은 미국 OpenAI의 자동 검사를 한 번 거쳐요. 그곳에는 저장되지 않아요.
                            </span>
                        </span>
                    </label>
                    <p className={ui.consentNote} id={sensitiveNoteId}>
                        동의하지 않으셔도 돼요. 다만 이 페이지로는 부탁할 수 없으니, 교회 사무국(
                        <a href={CHURCH_TEL.href}>{CHURCH_TEL.label}</a>)에 전화로 부탁해 주세요.
                    </p>
                </div>
            </div>

            {/* 사람에게는 보이지 않는 칸: 자동으로 채워지면 서버가 조용히 버린다 */}
            <input
                className={ui.honeypot}
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
            />

            <button type="submit" className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`} disabled={!valid || Boolean(busy)}>
                {busy ? '보내는 중…' : '기도 부탁 보내기'}
            </button>
            {textOk && missing.length > 0 && (
                <p className={ui.foot}>
                    {missing.length > 1 ? '위의 두 가지에 동의해 주시면 보낼 수 있어요.' : `${missing[0]} 동의해 주시면 보낼 수 있어요.`}
                </p>
            )}
            <p className={ui.foot}>연락처는 받지 않아요. 이 기기의 ‘내 기도’에서 다시 볼 수 있어요.</p>
        </form>
    );
};

// 고치기: 글과 이름만 고친다 (공개 범위·기간은 그대로, 기간은 '2주 더 부탁하기'로)
// 이름 칸은 부탁할 때 고른 공개 범위(asked)를 따른다: 팀만 보기로 받아 둔 기도도 기도 섬에 오르면 그 이름이 보인다
export const PrayerEditForm = ({ item, titleId, busy, onSubmit, onCancel }) => {
    const isPublic = item.vis !== 'team';
    const named = (item.asked ?? item.vis) !== 'team';
    const textRef = useRef(null);
    const first = { text: item.text || '', anon: !item.name, name: item.name || '' };
    const changed = (now) => now.text !== first.text || now.anon !== first.anon || now.name !== first.name;
    const { draft, put, found, reset } = useDraft(`edit:${item.id}`, first, changed);
    const { text, anon, name } = draft;
    const valid = text.trim().length >= 2;

    const submit = (e) => {
        e.preventDefault();
        if (!valid || busy) return;
        onSubmit({ text: text.trim(), name: named && !anon ? name.trim() : '' });
    };

    return (
        <form className={ui.body} onSubmit={submit} noValidate>
            <h2 id={titleId} className={`${ui.title} ${ui.titlePad}`}>기도 고치기</h2>
            <p className={ui.lead}>
                {isPublic && item.status !== 'pending'
                    ? '고친 글은 중보기도팀이 한 번 더 읽어 본 뒤 기도 섬에 보여요.'
                    : '고친 글은 중보기도팀에게 바로 전해져요.'}
            </p>
            {found && (
                <KeptNote
                    action="처음 글로 되돌리기"
                    onReset={() => {
                        reset();
                        textRef.current?.focus();
                    }}
                >
                    고치던 글이 남아 있어요.
                </KeptNote>
            )}
            <TextField ref={textRef} label="기도 제목" value={text} onChange={(next) => put({ text: next })} />
            {named && <NameField anon={anon} name={name} onAnon={(next) => put({ anon: next })} onName={(next) => put({ name: next })} />}
            <div className={ui.actions}>
                <button type="submit" className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`} disabled={!valid || Boolean(busy)}>
                    {busy ? '보내는 중…' : '고친 내용 보내기'}
                </button>
                <button type="button" className={ui.btnText} onClick={onCancel}>고치지 않고 돌아가기</button>
            </div>
        </form>
    );
};

// 보낸 뒤: 중보기도팀이 읽고 나면 섬이 떠오른다
export const PrayerDone = ({ item, titleId, onClose, onKeySend }) => {
    const team = item.vis === 'team';
    // 공개로 부탁했지만 많이 힘든 마음이 담겨 중보기도팀만 먼저 보기로 받아 둔 기도
    const held = team && item.asked === 'public';
    // 많이 힘든 마음이 담긴 글 (서버가 보낸 뒤 한 번 알려 준다: 낱말 목록이나 OpenAI 검사. 팀에게만 부탁한 글도)
    const crisis = held || Boolean(item.crisis);

    return (
        <>
            {!team && <img className={ui.art} src={risingIsle} width="1200" height="520" alt="" />}
            <div className={ui.body}>
                <h2 id={titleId} className={`${ui.title} ${team ? ui.titlePad : ''}`}>{team ? '중보기도팀에게 전했어요' : '기도 부탁을 받았어요'}</h2>
                <p className={ui.text}>
                    {held && '중보기도팀이 먼저 읽고 화요일 중보기도회에서 함께 기도할게요. 기도 섬에 올릴지는 중보기도팀이 살펴본 뒤 정해요.'}
                    {!held && (team
                        ? '홈페이지에는 올라가지 않아요. 중보기도팀이 읽고, 화요일 중보기도회에서 함께 기도할게요.'
                        : '중보기도팀이 읽은 뒤 섬을 띄워요. 보통 하루 안에 떠올라요. 화요일 중보기도회에서도 함께 기도할게요.')}
                </p>
                {crisis && <CrisisBox className={ui.crisisDone} />}
                <div className={ui.actions}>
                    <button type="button" className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`} onClick={onClose}>확인</button>
                    <button type="button" className={`${ui.btn} ${ui.btnSecondary} ${ui.btnBlock}`} onClick={onKeySend}>
                        PC·휴대폰 다른 기기에서도 보기
                    </button>
                </div>
            </div>
        </>
    );
};
