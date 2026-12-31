import React, { Fragment, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { GIFTS, ISLAND, SAMPLE, VERSE } from '../../../content/prayer';
import { formatDay } from '../../../lib/prayers';
import { trapTab } from '../pageHold';
import { PeopleIcon } from '../PrayerArt';
import { GIFT_ART, PET_ART, SONG_ART } from './assets';
import { Beat, XIcon } from './IslandBits';
import { isSample, isThanks, PET_NAMES, whoOf } from './rules';
import { SONGS } from './songs';
import ui from '../PrayerUI.module.css';
import s from './Island.module.css';

// 섬에서 펼치는 종이 다섯 장: 편지(기도 제목) · 다리가 놓인 뒤 · 종 · 내 동물 고르기 · 찬양 고르기.
// 읽는 동안 놀이는 멈추고 글만 보인다. 높이를 미리 재서 카메라를 비켜 두려고, 닫혀 있을 때도 화면 밖에 그려 둔다.
// 휴대폰은 아래에서, 넓은 화면의 편지와 종은 오른쪽에서 나온다 (shape 는 stage.js 가 화면 비율로 정해 준다).
const Close = ({ label, onClose }) => (
    <button type="button" className={s.close} aria-label={label} onClick={onClose}><XIcon /></button>
);

// 문장마다 통째로 줄이 바뀌는 글
const Lines = ({ text }) => (
    <p className={s.doneText}>{text.map((line) => <Fragment key={line}><span>{line}</span> </Fragment>)}</p>
);

const Letter = ({ item, prayed, joyed, gave, onPray, onJoy, onGifts, onClose, titleId }) => {
    const thanks = isThanks(item);
    const sample = isSample(item);
    const did = thanks ? joyed : prayed;
    const hint = did ? '내일 다시 와서 한 칸 더 놓을 수 있어요.' : '천천히 읽고, 기도한 다음 눌러 주세요.';
    const sampleHint = did ? SAMPLE.did : SAMPLE.hint;
    return (
        <>
            <div className={s.paperTop}>
                <p className={s.who}>{[whoOf(item), formatDay(thanks ? item.answeredAt : item.createdAt)].filter(Boolean).join(' · ')}</p>
                <Close label="편지 닫기" onClose={onClose} />
            </div>
            <div key={item.id} className={s.paperBody}>
                {sample && <p id={`${titleId}-sample`} className={s.sampleNote}>{SAMPLE.note}</p>}
                <h2 id={titleId} className={s.letterTitle} tabIndex={-1} aria-describedby={sample ? `${titleId}-sample` : undefined}>{item.title}</h2>
                {thanks ? (
                    <>
                        <p className={s.note}>{item.answerNote || '함께 기도해 주셔서 고마워요.'}</p>
                        <p className={s.old}>부탁했던 기도: {item.text}</p>
                    </>
                ) : (
                    <>
                        <p className={s.letterText}>{item.text}</p>
                        {!sample && <p className={s.team}>
                            <PeopleIcon />
                            {item.teamPrayedAt
                                ? `${formatDay(item.teamPrayedAt)} 화요 중보기도회에서 함께 기도했어요`
                                : '다음 화요일 중보기도회에서 함께 기도해요'}
                        </p>}
                    </>
                )}
            </div>
            <div className={s.paperEnd}>
                {!thanks && (
                    <p className={s.letterHint}>{sample ? sampleHint : hint}</p>
                )}
                {!thanks && !sample && did && !gave && (
                    <button type="button" className={`${ui.btn} ${ui.btnPrimary} ${s.wide}`} onClick={onGifts}>문 앞에 선물 두고 가기</button>
                )}
                <button type="button" className={`${ui.btn} ${ui.btnPrimary} ${s.wide}`} disabled={did} onClick={thanks ? onJoy : onPray}>
                    {thanks && (did ? '함께 기뻐했어요' : '함께 기뻐해요')}
                    {!thanks && (did ? (sample ? SAMPLE.tried : '오늘 기도했어요') : '기도했어요')}
                </button>
            </div>
        </>
    );
};

const Gifts = ({ gave, onGift }) => {
    const left = GIFTS[gave];
    if (left) return <p className={s.giftDone} role="status">문 앞에 {left.name} 놓았어요. ‘{left.say}’</p>;
    return (
        <div className={s.gifts} role="group" aria-label="문 앞에 두고 갈 선물">
            <p className={s.giftAsk}>문 앞에 선물도 두고 갈까요?</p>
            {GIFTS.map((gift, i) => (
                <button key={gift.kind} type="button" className={s.gift} onClick={() => onGift(i)}>
                    <img src={GIFT_ART[gift.kind]} width="60" height="60" alt="" />
                    <span>{gift.say}</span>
                </button>
            ))}
        </div>
    );
};

// 찬양 한 줄. 고른 줄에만 바탕색과, 소리가 나고 있다는 막대가 붙는다
const Song = ({ art, title, note, on, live, onClick }) => (
    <button type="button" className={s.song} aria-pressed={on} onClick={onClick}>
        <img src={SONG_ART[art]} width="56" height="56" alt="" loading="lazy" />
        <span className={s.songText}>
            <span className={s.songTitle}>{title}</span>
            {note && <span className={s.songNote}>{note}</span>}
        </span>
        {on && live && <Beat />}
    </button>
);

const Papers = ({
    ref, open, shape, flat, evening, item, prayed, joyed, gave, done, goOn, bellTitle, pet, song, flowing,
    onClose, onPray, onJoy, onGifts, onGift, onNext, onPet, onSong, onQuiet,
}) => {
    const box = useRef(null);
    const bellEnd = flat ? '목록으로 돌아가기' : '마을로 돌아가기';
    const nowTitle = SONGS.find(({ id }) => id === flowing)?.title;

    // 펼친 종이의 제목으로 초점을 옮긴다 (화면 낭독기가 제목부터 읽는다)
    useEffect(() => {
        if (open) box.current?.querySelector('[data-open] [tabindex="-1"]')?.focus({ preventScroll: true });
    }, [open, item?.id]);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    const paper = (key, look, content) => (
        <section
            className={`${s.sheet} ${look || ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`prayer-paper-${key}`}
            data-open={open === key ? '' : undefined}
            inert={open !== key}
        >
            <div className={s.paper} ref={(el) => { ref.current[key] = el; }} data-lenis-prevent>{content}</div>
        </section>
    );

    return createPortal(
        <div
            ref={box}
            className={s.papers}
            data-wide={shape.wide && !flat ? '1' : '0'}
            data-low={shape.low && !flat ? '1' : '0'}
            data-flat={flat ? '1' : '0'}
            data-time={evening ? 'eve' : 'day'}
            onKeyDown={(e) => trapTab(e, box.current?.querySelector('[data-open]'))}
        >
            {/* 종이 바깥을 누르면 닫힌다. 다리가 놓인 뒤의 종이는 단추로만 (선물을 고르다 잘못 닫히지 않게) */}
            <div className={s.scrim} data-on={open ? '' : undefined} aria-hidden="true" onClick={open === 'done' ? undefined : onClose} />

            {paper('letter', s.letter, item && (
                <Letter
                    item={item}
                    prayed={prayed}
                    joyed={joyed}
                    gave={gave != null}
                    titleId="prayer-paper-letter"
                    onPray={onPray}
                    onJoy={onJoy}
                    onGifts={onGifts}
                    onClose={onClose}
                />
            ))}

            {paper('done', s.done, (
                <>
                    <h2 id="prayer-paper-done" className={s.doneTitle} tabIndex={-1}>{done.title}</h2>
                    <Lines text={done.lines} />
                    {done.gifts && <Gifts gave={gave} onGift={onGift} />}
                    <div className={s.doneActions} data-solo={goOn ? undefined : ''}>
                        <button type="button" className={`${ui.btn} ${s.soft}`} onClick={onClose}>둘러보기</button>
                        {goOn && <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={onNext}>다음 섬으로</button>}
                    </div>
                </>
            ))}

            {paper('bell', s.bell, (
                <>
                    <h2 id="prayer-paper-bell" className={s.doneTitle} tabIndex={-1}>{bellTitle}</h2>
                    <blockquote className={s.verse}>
                        <p>{VERSE.text}</p>
                        <cite>{VERSE.cite}</cite>
                    </blockquote>
                    <p className={s.doneText}>오늘은 여기까지 걸어도 좋아요.</p>
                    <button type="button" className={`${ui.btn} ${ui.btnPrimary} ${s.wide}`} onClick={onClose}>{bellEnd}</button>
                </>
            ))}

            {paper('pets', s.pets, (
                <>
                    <div className={s.paperTop}>
                        <h2 id="prayer-paper-pets" className={s.doneTitle} tabIndex={-1}>{ISLAND.pets}</h2>
                        <Close label="닫기" onClose={onClose} />
                    </div>
                    <Lines text={ISLAND.paws} />
                    <div className={s.petGrid}>
                        {Object.entries(PET_NAMES).map(([name, label]) => (
                            <button key={name} type="button" className={s.petBtn} aria-pressed={name === pet} onClick={() => onPet(name)}>
                                <img src={PET_ART[name]} width="84" height="84" alt="" loading="lazy" />
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>
                </>
            ))}

            {/* 누르면 바로 바뀌어 들린다. 여러 곡을 눌러 보며 고르게, 창은 닫지 않고 둔다 */}
            {paper('songs', s.songs, (
                <>
                    <div className={s.paperTop}>
                        <h2 id="prayer-paper-songs" className={s.doneTitle} tabIndex={-1}>{ISLAND.songs}</h2>
                        <Close label="닫기" onClose={onClose} />
                    </div>
                    <div className={s.songList}>
                        <Song art="all" title={ISLAND.songAll} note={!song && nowTitle ? ISLAND.songNow(nowTitle) : ISLAND.songTurn} on={!song} live={Boolean(nowTitle)} onClick={() => onSong(null)} />
                        {SONGS.map(({ id, title }) => (
                            <Song key={id} art={id} title={title} on={id === song} live={id === flowing} onClick={() => onSong(id)} />
                        ))}
                    </div>
                    <div className={s.doneActions}>
                        <button type="button" className={`${ui.btn} ${s.soft}`} onClick={onQuiet}>찬양 끄기</button>
                        <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={onClose}>이대로 들을게요</button>
                    </div>
                </>
            ))}
        </div>,
        document.body,
    );
};

export default Papers;
