import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CHURCH_TEL } from '../../content/prayer';
import { formatDay, formatKey, isExpired, keyDigits, keyLink, KEY_LENGTH } from '../../lib/prayers';
import { useBackStep } from './backStep';
import { metaOf } from './island/rules';
import { useHoldFirst } from './pageHold';
import { BackIcon, NextIcon } from './PrayerArt';
import ui from './PrayerUI.module.css';

// 내 기도 · 다른 기기로 보내기 · 내 기도 불러오기 (시트 안).
// 내 기도 열쇠(숫자 8자리) 하나로 PC·휴대폰 어디서든 고치고, 지우고, 감사 편지를 보낸다. 로그인·연락처 없음.
// 바탕색이 있는 네모는 누르거나 적는 칸에만 쓴다 (PrayerDetail 과 같은 약속).

// held: 공개로 부탁했지만 지금은 중보기도팀만 보는 기도 (기도 섬에 올릴지는 팀이 정한다)
const statusText = (p) => {
    const held = p.vis === 'team' && p.asked === 'public';
    if (p.status === 'pending') {
        if (held) return '중보기도팀이 먼저 읽고 있어요';
        return p.vis === 'team' ? '중보기도팀에게 전했어요 · 홈페이지에는 올리지 않아요' : '중보기도팀이 읽어 보고 있어요';
    }
    if (p.status === 'answered') return '감사 편지를 보냈어요';
    if (isExpired(p)) return '기도 기간이 끝났어요';
    const until = `${formatDay(p.until)}까지`;
    if (p.vis === 'team') return `중보기도팀만 기도해요 · ${until}`;
    return `${metaOf(p)} · ${until}${p.editPending ? '\u00a0· 고친\u00a0글\u00a0확인\u00a0중' : ''}`; // 줄이 바뀌어도 '고친 글 확인 중'은 붙어 다니게
};

// '내 기도'로 돌아가는 버튼: 한 걸음 들어간 화면(자세히 · 보내기 · 불러오기)의 제목 위 왼쪽, 닫기 원과 같은 줄
export const BackToMine = ({ onBack }) => (
    <button type="button" className={`${ui.link} ${ui.back}`} aria-label="내 기도로 돌아가기" onClick={onBack}>
        <BackIcon />
        내 기도
    </button>
);

export const PrayerMine = ({ titleId, list, keyValue, loading, highlight = [], onOpen, onKeySend, onKeyLoad, onUnlink }) => {
    const reduce = useReducedMotion();
    const keyTitleId = useId();
    const confirmId = useId();
    const [confirm, setConfirm] = useState(false);
    const keepRef = useRef(null);
    const unlinkRef = useRef(null);
    const loadRef = useRef(null);
    const confirmRef = useRef(null);
    const asked = useRef(false);
    const holdFirst = useHoldFirst(confirm);
    useBackStep(confirm ? 1 : 0, () => setConfirm(false));

    // 묻는 칸이 열리면 그 칸이 보이게 올리고 '그대로 두기'로, 닫히면 누른 버튼으로 (지운 뒤에는 그 버튼이 없어 '불러오기'로)
    useEffect(() => {
        if (confirm) {
            keepRef.current?.focus({ preventScroll: true });
            confirmRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
        } else if (asked.current) {
            (unlinkRef.current || loadRef.current)?.focus({ preventScroll: true });
        }
        asked.current = confirm;
    }, [confirm, reduce]);

    let rows;
    if (loading) {
        rows = <p className={ui.lead} aria-busy="true">내 기도를 불러오고 있어요.</p>;
    } else if (list.length) {
        rows = (
            <>
                <p className={ui.lead}>
                    {list.some((p) => p.status !== 'answered') ? '누르면 고치거나 감사 편지를 보낼 수 있어요.' : '누르면 보낸 감사 편지를 다시 볼 수 있어요.'}
                </p>
                <ul className={ui.mineList}>
                    {list.map((p, i) => {
                        const fresh = highlight.includes(p.id) && !reduce;
                        return (
                            <motion.li
                                key={p.id}
                                initial={fresh ? { opacity: 0, transform: 'translateY(8px)' } : false}
                                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                                transition={{ duration: 0.3, delay: fresh ? 0.08 + i * 0.06 : 0, ease: [0.16, 1, 0.3, 1] }}
                            >
                                <button type="button" className={ui.tile} onClick={() => onOpen(p.id)}>
                                    <span className={ui.tileText}>
                                        <span className={ui.tileTitle}>{p.title}</span>
                                        <span className={ui.tileNote}>{statusText(p)}</span>
                                    </span>
                                    <NextIcon />
                                </button>
                            </motion.li>
                        );
                    })}
                </ul>
            </>
        );
    } else {
        rows = <p className={ui.lead}>지금은 내 기도가 없어요. 다른 기기에서 부탁했다면 아래에서 불러올 수 있어요.</p>;
    }

    return (
        <div className={ui.body}>
            <h2 id={titleId} className={`${ui.title} ${ui.titlePad}`}>내 기도</h2>
            {rows}

            {keyValue && (
                <section className={ui.device} aria-labelledby={keyTitleId}>
                    <h3 id={keyTitleId} className={ui.head}>다른 휴대폰이나 PC에서도</h3>
                    <p className={ui.sub}>‘내 기도 열쇠’ 번호를 넣으면 똑같이 볼 수 있어요.</p>
                    <p className={ui.keyNum}>{formatKey(keyValue)}</p>
                </section>
            )}

            <div className={ui.actions} onClickCapture={holdFirst}>
                {keyValue && (
                    <button type="button" className={`${ui.btn} ${ui.btnSecondary} ${ui.btnBlock}`} onClick={onKeySend}>다른 기기로 보내기</button>
                )}
                <button ref={loadRef} type="button" className={`${ui.btn} ${ui.btnSecondary} ${ui.btnBlock}`} onClick={onKeyLoad}>
                    다른 기기에서 부탁한 기도 불러오기
                </button>
                {keyValue && !confirm && (
                    <button ref={unlinkRef} type="button" className={ui.btnText} onClick={() => setConfirm(true)}>
                        이 기기에서 내 기도 지우기
                    </button>
                )}
                {keyValue && confirm && (
                    <div ref={confirmRef} className={ui.confirm} role="group" aria-labelledby={confirmId}>
                        <p className={ui.head} id={confirmId}>이 기기에서 내 기도를 지울까요?</p>
                        <p className={ui.confirmText}>
                            기도는 그대로 남아요. 열쇠 번호 {formatKey(keyValue)}만 있으면 언제든 다시 불러올 수 있어요.
                            교회나 가족이 함께 쓰는 기기라면 지워 두세요.
                        </p>
                        <div className={ui.pair}>
                            <button ref={keepRef} type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={() => setConfirm(false)}>그대로 두기</button>
                            <button
                                type="button"
                                className={`${ui.btn} ${ui.btnPrimary}`}
                                onClick={() => {
                                    setConfirm(false);
                                    onUnlink();
                                }}
                            >
                                지우기
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// QR 그림: 링크(열쇠는 # 뒤)를 진짜 QR로. 그림 그리는 부분은 이 화면을 열 때만 불러온다.
// 카메라가 읽으려면 둘레에 네 칸만큼 흰 자리가 있어야 하는데, 흰 시트의 여백이 그 자리를 맡는다 (PrayerUI 의 qrBox)
const useQr = (text) => {
    const [qr, setQr] = useState(null);
    useEffect(() => {
        let alive = true;
        import('qrcode-generator')
            .then(({ default: qrcode }) => {
                const code = qrcode(0, 'M');
                code.addData(text);
                code.make();
                const n = code.getModuleCount();
                let d = '';
                for (let r = 0; r < n; r += 1) {
                    for (let c = 0; c < n; c += 1) {
                        if (code.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
                    }
                }
                if (alive) setQr({ size: n, d });
            })
            .catch(() => {
                if (alive) setQr(null);
            });
        return () => {
            alive = false;
        };
    }, [text]);
    return qr;
};

export const PrayerKeySend = ({ titleId, keyValue, onBack, onToast }) => {
    const link = keyLink(keyValue);
    const qr = useQr(link);
    const shown = formatKey(keyValue);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(shown);
            onToast('열쇠 번호를 복사했어요');
        } catch {
            onToast('복사하지 못했어요. 번호를 직접 적어 주세요.');
        }
    };

    // 휴대폰: 공유 창에서 카카오톡 → 나와의 채팅. 공유 창이 없으면 링크를 복사해 둔다
    const share = async () => {
        const text = `신탄진침례교회 중보기도 · 내 기도 열쇠 ${shown}`;
        if (navigator.share) {
            try {
                await navigator.share({ title: '내 기도 열쇠', text, url: link });
                return;
            } catch (e) {
                if (e?.name === 'AbortError') return;
            }
        }
        try {
            await navigator.clipboard.writeText(`${text}\n${link}`);
            onToast('링크를 복사했어요. 카카오톡 ‘나와의 채팅’에 붙여 넣어 주세요.');
        } catch {
            onToast('보내지 못했어요. 열쇠 번호를 직접 적어 주세요.');
        }
    };

    return (
        <div className={ui.body}>
            <BackToMine onBack={onBack} />
            <h2 id={titleId} className={ui.title}>다른 기기로 보내기</h2>
            <p className={ui.lead}>다른 기기에서 중보기도 화면을 조금 내리면 ‘내&nbsp;기도’ 버튼이 나와요. 거기서 ‘불러오기’&#8288;를 누르고 이 번호를 적으면 돼요.</p>
            <div className={ui.keyCopy}>
                <p className={ui.keyNum}>{shown}</p>
                <button type="button" className={`${ui.btn} ${ui.btnSecondary}`} onClick={copy}>번호 복사</button>
            </div>
            <button type="button" className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`} onClick={share}>카카오톡으로 나에게 보내기</button>
            <p className={ui.keyHelp}>공유 창에서 카카오톡 → ‘나와의 채팅’을 고르세요. PC 카카오톡에서 그 링크를 누르면 번호를 적지 않아도 바로 열려요.</p>
            <div className={ui.qrBox}>
                {qr ? (
                    <svg className={ui.qr} viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label="내 기도 열쇠 QR 코드" shapeRendering="crispEdges">
                        <path d={qr.d} fill="#1d1d1f" />
                    </svg>
                ) : (
                    <span className={ui.qr} aria-hidden="true" />
                )}
                <p>휴대폰 카메라로 이 그림을 찍으면 그 휴대폰에서도 내 기도가 열려요.</p>
            </div>
            <p className={ui.keyHelp}>열쇠를 아는 사람은 내 기도를 고치거나 지울 수 있어요. 다른 사람에게는 알려 주지 마세요.</p>
        </div>
    );
};

export const PrayerKeyLoad = ({ titleId, busy, error, merging, onSubmit, onBack, onTyping }) => {
    const inputId = useId();
    const inputRef = useRef(null);
    const [value, setValue] = useState('');
    const digits = keyDigits(value);
    const ready = digits.length === KEY_LENGTH;

    // 틀린 번호면 칸을 통째로 골라 두어, 지우지 않고 바로 다시 적을 수 있게
    useEffect(() => {
        if (!error) return;
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.select();
    }, [error]);

    const submit = (e) => {
        e.preventDefault();
        if (ready && !busy) onSubmit(digits);
    };

    return (
        <form className={ui.body} onSubmit={submit} noValidate>
            <BackToMine onBack={onBack} />
            <h2 id={titleId} className={ui.title}>내 기도 불러오기</h2>
            <p className={ui.lead}>다른 기기의 ‘내 기도’에 있는 열쇠 번호 8자리를 적어 주세요.</p>
            <label className={ui.label} htmlFor={inputId}>내 기도 열쇠</label>
            <input
                ref={inputRef}
                id={inputId}
                className={ui.keyInput}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                maxLength={KEY_LENGTH + 1}
                placeholder="0000-0000"
                value={value}
                onChange={(e) => {
                    setValue(formatKey(e.target.value));
                    onTyping();
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${inputId}-err` : undefined}
                autoFocus
            />
            {error && <p className={ui.keyErr} id={`${inputId}-err`} role="alert">{error}</p>}
            {merging && <p className={ui.keyHelp}>이 기기에서 부탁한 기도도 불러온 열쇠로 함께 묶여요.</p>}
            <div className={`${ui.actions} ${ui.keyGo}`}>
                <button type="submit" className={`${ui.btn} ${ui.btnPrimary} ${ui.btnBlock}`} disabled={!ready || Boolean(busy)}>
                    {busy ? '불러오는 중…' : '불러오기'}
                </button>
            </div>
            <p className={ui.keyHelp}>
                카카오톡으로 받은 링크를 누르면 적지 않아도 바로 불러와요. 열쇠를 잊으셨으면 중보기도팀(교회{' '}
                <a href={CHURCH_TEL.href}>{CHURCH_TEL.label}</a>)에 말씀해 주세요.
            </p>
        </form>
    );
};
