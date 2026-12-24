import React, { useEffect, useId, useRef, useState } from 'react';
import { DEFAULT_PERIOD, LIMITS, PERIODS, makeTitle } from '../../../content/prayer';
import { wordFlags } from '../../../lib/prayerCheck';
import { KEEP_DAYS, addDays } from '../../../lib/prayerCore';
import { formatDay } from '../../../lib/prayers';
import { AutoCheckBox, CrisisBox, Icon } from './TeamParts';
import s from './PrayerTeam.module.css';

// 기도 제목 추가하기: 현장에서 받은 기도(종이 · 전화 · 말)를 중보기도팀이 대신 적는다.
// 묻는 말과 차례는 홈페이지의 '기도 부탁하기'(components/prayer/PrayerForm.jsx)와 맞춘다. 다른 점은 셋:
//   · 팀이 이미 읽은 글이라 확인 단계 없이 바로 순서지에 들어간다. 그래서 '중보기도팀만'이 먼저 골라져 있다
//   · '부탁하신 분'은 팀만 보는 이름이다. 홈페이지에 보일 이름과 칸을 나눠, 이름 없이 부탁하신 분의 이름이 올라가지 않게 한다
//   · 동의는 부탁하신 분께 여쭤본 것을 팀이 누른다 (한 분마다 새로. 이어서 적을 때도 비워 둔다)
// onSave(보낼 것, 이어서 적을지) 는 저장되면 true.
// onDraft(적던 것 | null): 시트를 잘못 닫아도 이어서 적을 수 있게 화면이 기억한다. 민감한 글이라 이 기기에는 저장하지 않는다.
const TITLE_MAX = 30;
const EMPTY = {
    text: '',
    asker: '',
    vis: 'team',
    named: false,
    name: '',
    period: DEFAULT_PERIOD,
    title: null, // null 이면 글에서 저절로 만든다
    sensitive: false,
    consent: false,
};
const written = (form) => [form.text, form.asker, form.name, form.title].some((value) => value?.trim());

const VIS_OPTIONS = [
    { id: 'team', title: '중보기도팀만', text: '홈페이지에는 올리지 않고 순서지에만 넣어요.' },
    { id: 'public', title: '교회 식구들과 함께', text: '순서지에 넣고 홈페이지 기도 섬에도 띄워요. 누구나 볼 수 있어요.' },
];

const Agree = ({ inputRef, checked, missing, onChange, title, text }) => (
    <label className={s.agree}>
        <input
            ref={inputRef}
            type="checkbox"
            className={s.srInput}
            checked={checked}
            aria-invalid={(missing && !checked) || undefined}
            onChange={(e) => onChange(e.target.checked)}
        />
        <span className={s.agreeBox} aria-hidden="true"><Icon name="check" /></span>
        <span>
            <span className={s.choiceTitle}>{title}</span>
            <span className={s.choiceText}>{text}</span>
        </span>
    </label>
);

const AddCard = ({ today, draft, startTyping = false, busy = false, onSave, onDraft }) => {
    const [form, setForm] = useState(() => ({ ...EMPTY, ...draft }));
    const [kept, setKept] = useState(() => written({ ...EMPTY, ...draft })); // 적다가 닫은 기도를 다시 연 때
    const [error, setError] = useState(null); // { at: 'text' | 'agree', text }
    const [saved, setSaved] = useState(false); // 저장한 뒤 닫히거나 넘어가는 동안 한 번 더 눌러도 두 번 적히지 않게
    const base = useId();
    const id = (name) => `${base}-${name}`;
    const textRef = useRef(null);
    const sensitiveRef = useRef(null);
    const consentRef = useRef(null);

    const set = (patch) => setForm((old) => ({ ...old, ...patch }));
    const isPublic = form.vis === 'public';
    const clean = form.text.trim();
    const title = form.title ?? (clean.length >= 2 ? makeTitle(clean) : '');
    const days = PERIODS.find((option) => option.id === form.period).days;
    // 저장하면 바로 섬이 떠오르니, 확인 카드에서 보던 자동 검사(낱말 목록)를 적는 동안 보여 준다
    const flags = wordFlags(form.text);

    useEffect(() => {
        onDraft(!saved && written(form) ? form : null);
    }, [form, saved, onDraft]);

    // '하나 더 적기'로 넘어온 새 카드는 바로 적을 수 있게
    useEffect(() => {
        if (startTyping) textRef.current?.focus({ preventScroll: true });
    }, [startTyping]);

    const clear = () => {
        setForm((old) => ({ ...EMPTY, vis: old.vis, period: old.period }));
        setKept(false);
        setError(null);
        textRef.current?.focus();
    };

    const save = async (again) => {
        if (busy || saved) return;
        if (clean.length < 2) {
            setError({ at: 'text', text: '기도 글을 두 글자 이상 적어 주세요.' });
            textRef.current?.focus();
            return;
        }
        if (!form.sensitive || (isPublic && !form.consent)) {
            setError({ at: 'agree', text: '부탁하신 분께 여쭤본 뒤 위 칸을 눌러 주세요.' });
            (form.sensitive ? consentRef : sensitiveRef).current?.focus();
            return;
        }
        setError(null);
        const done = await onSave({
            text: clean,
            title: title.trim() || makeTitle(clean),
            asker: form.asker.trim(),
            vis: form.vis,
            name: isPublic && form.named ? form.name.trim() : '',
            period: form.period,
            sensitive: true,
            consent: isPublic,
        }, again);
        if (done) setSaved(true);
    };

    return (
        <form className={`${s.card} ${s.flat}`} aria-busy={busy} noValidate onSubmit={(e) => e.preventDefault()}>
            <p className={s.panelText}>종이나 전화, 말로 부탁받은 기도 제목을 대신 적어요. 저장하면 바로 순서지에 들어가요.</p>
            {kept && (
                <p className={s.kept}>
                    <span>적던 기도를 그대로 두었어요.</span>
                    <button type="button" className={s.linkBtn} onClick={clear}>지우고 새로 적기</button>
                </p>
            )}

            <div className={s.field}>
                <label className={s.label} htmlFor={id('text')}>기도 글</label>
                <textarea
                    ref={textRef}
                    id={id('text')}
                    className={s.textarea}
                    value={form.text}
                    maxLength={LIMITS.text}
                    placeholder="예: 다음 주 어머니 무릎 수술이 잘 끝나도록 기도해 주세요."
                    aria-describedby={`${id('text-help')}${error?.at === 'text' ? ` ${id('text-error')}` : ''}`}
                    aria-invalid={error?.at === 'text' || undefined}
                    onChange={(e) => {
                        set({ text: e.target.value });
                        if (error?.at === 'text') setError(null);
                    }}
                />
                <p className={s.help} id={id('text-help')}>
                    <span>다른 분을 위한 기도라면 그분 이름은 빼고 적어 주세요.</span>
                    <span className={s.count}>{form.text.length}/{LIMITS.text}</span>
                </p>
                {error?.at === 'text' && <p className={s.error} id={id('text-error')} role="alert">{error.text}</p>}
                <div className={s.live} aria-live="polite">
                    {flags.includes('crisis') && <CrisisBox mode={isPublic ? 'write' : 'team'} phone="tell" />}
                    {isPublic && <AutoCheckBox flags={flags} tip="홈페이지에서는 누구나 볼 수 있으니 빼고 적어 주세요." />}
                </div>
            </div>

            <div className={s.field}>
                <label className={s.label} htmlFor={id('asker')}>부탁하신 분 (중보기도팀만 봐요)</label>
                <input
                    id={id('asker')}
                    className={s.input}
                    type="text"
                    value={form.asker}
                    maxLength={LIMITS.name}
                    placeholder="예: 홍길동 집사"
                    autoComplete="off"
                    enterKeyHint="done"
                    aria-describedby={id('asker-help')}
                    onChange={(e) => set({ asker: e.target.value })}
                />
                <p className={s.help} id={id('asker-help')}>
                    <span>비워 두어도 돼요. 적어 두면 나중에 이름으로 찾을 수 있어요.</span>
                </p>
            </div>

            <fieldset className={s.group}>
                <legend className={s.label}>누구와 함께 기도할까요?</legend>
                <div className={s.choices}>
                    {VIS_OPTIONS.map((option) => (
                        <label key={option.id} className={s.choice}>
                            <input
                                type="radio"
                                className={s.srInput}
                                name={id('vis')}
                                checked={form.vis === option.id}
                                onChange={() => set({ vis: option.id })}
                            />
                            <span className={s.mark} aria-hidden="true" />
                            <span>
                                <span className={s.choiceTitle}>{option.title}</span>
                                <span className={s.choiceText}>{option.text}</span>
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>

            {isPublic && (
                <fieldset className={s.group}>
                    <legend className={s.label}>홈페이지에 이름을 보일까요?</legend>
                    <div className={s.pills}>
                        <label className={s.pill}>
                            <input type="radio" className={s.srInput} name={id('named')} checked={!form.named} onChange={() => set({ named: false })} />
                            이름 없이
                        </label>
                        <label className={s.pill}>
                            <input
                                type="radio"
                                className={s.srInput}
                                name={id('named')}
                                checked={form.named}
                                onChange={() => setForm((old) => ({ ...old, named: true, name: old.name || old.asker }))}
                            />
                            이름 보이기
                        </label>
                    </div>
                    {form.named && (
                        <>
                            <input
                                className={`${s.input} ${s.under}`}
                                type="text"
                                value={form.name}
                                maxLength={LIMITS.name}
                                placeholder="예: 홍길동 집사, 은혜 엄마"
                                aria-label="홈페이지에 보일 이름"
                                autoComplete="off"
                                enterKeyHint="done"
                                aria-describedby={id('name-help')}
                                onChange={(e) => set({ name: e.target.value })}
                            />
                            <p className={s.help} id={id('name-help')}><span>기도 옆에 이대로 보여요. 비워 두면 이름 없이 보여요.</span></p>
                        </>
                    )}
                </fieldset>
            )}

            <fieldset className={s.group}>
                <legend className={s.label}>얼마 동안 기도할까요?</legend>
                <div className={s.pills}>
                    {PERIODS.map((option) => (
                        <label key={option.id} className={s.pill}>
                            <input
                                type="radio"
                                className={s.srInput}
                                name={id('period')}
                                checked={form.period === option.id}
                                onChange={() => set({ period: option.id })}
                            />
                            {option.label}
                        </label>
                    ))}
                </div>
                <p className={s.help}><span>{formatDay(addDays(today, days))}까지예요. 나중에 2주씩 늘릴 수 있어요.</span></p>
            </fieldset>

            <div className={s.field}>
                <label className={s.label} htmlFor={id('title')}>{isPublic ? '순서지와 섬 이름표에 보일 짧은 제목' : '순서지에 보일 짧은 제목'}</label>
                <input
                    id={id('title')}
                    className={s.input}
                    type="text"
                    value={title}
                    maxLength={TITLE_MAX}
                    autoComplete="off"
                    enterKeyHint="done"
                    aria-describedby={id('title-help')}
                    onChange={(e) => set({ title: e.target.value })}
                    onBlur={() => {
                        // 다 지우고 나가면 다시 글에서 저절로 만든다
                        if (!title.trim()) set({ title: null });
                    }}
                />
                <p className={s.help} id={id('title-help')}>
                    <span>글에서 저절로 만들어요. 고쳐도 돼요.</span>
                    <span className={s.count}>{title.length}/{TITLE_MAX}</span>
                </p>
            </div>

            <fieldset className={s.group} aria-describedby={error?.at === 'agree' ? id('agree-error') : id('agree-help')}>
                <legend className={s.label}>부탁하신 분께 여쭤봤나요?</legend>
                <div className={s.agrees}>
                    <Agree
                        inputRef={sensitiveRef}
                        checked={form.sensitive}
                        missing={error?.at === 'agree'}
                        onChange={(checked) => {
                            set({ sensitive: checked });
                            setError(null);
                        }}
                        title="적어 두는 데 동의하셨어요"
                        text={`건강·신앙 같은 내용은 중보기도에만 쓰고, 기도가 끝나고 ${KEEP_DAYS}일 뒤 지운다고 알려 드렸어요.`}
                    />
                    {isPublic && (
                        <Agree
                            inputRef={consentRef}
                            checked={form.consent}
                            missing={error?.at === 'agree'}
                            onChange={(checked) => {
                                set({ consent: checked });
                                setError(null);
                            }}
                            title="홈페이지에 올리는 데 동의하셨어요"
                            text={form.named ? '누구나 볼 수 있고 이름도 보인다고 알려 드렸어요.' : '누구나 볼 수 있다고 알려 드렸어요.'}
                        />
                    )}
                </div>
                {error?.at === 'agree'
                    ? <p className={s.error} id={id('agree-error')} role="alert">{error.text}</p>
                    : <p className={s.hint} id={id('agree-help')}>아직 여쭤보지 못했다면 여기에 적지 말고, 종이로 함께 기도해 주세요.</p>}
            </fieldset>

            <div className={s.actions}>
                <button type="button" className={`${s.btn} ${s.primary}`} disabled={busy || saved} onClick={() => save(false)}>
                    <Icon name="checklist" />저장하기
                </button>
                <button type="button" className={s.btn} disabled={busy || saved} onClick={() => save(true)}>
                    <Icon name="add" />저장하고 하나 더 적기
                </button>
            </div>
        </form>
    );
};

export default AddCard;
