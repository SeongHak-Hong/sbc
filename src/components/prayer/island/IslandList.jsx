import React, { Fragment } from 'react';
import { ISLAND, SAMPLE } from '../../../content/prayer';
import { Bar, PawIcon } from './IslandBits';
import { BRIDGE, isPending, isSample, isThanks, labelOf, metaOf, planksOf, whoOf } from './rules';
import ui from '../PrayerUI.module.css';
import s from './Island.module.css';

// 섬 대신 목록으로 보기. 3D 를 쓸 수 없는 기기나 데이터를 아끼는 기기에서는 여기가 첫 화면이 된다.
// 길에는 열두 섬까지만 뜨지만, 목록에서는 모든 기도 제목을 볼 수 있다.
const Card = ({ item, prayed, onOpen }) => (
    <li>
        <button
            type="button"
            className={s.card}
            data-prayer-id={item.id}
            data-did={prayed ? '' : undefined}
            aria-label={labelOf(item, prayed)}
            onClick={(e) => onOpen(item.id, e.currentTarget)}
        >
            {isSample(item) && <span className={s.tagSample}>{SAMPLE.who}</span>}
            <span className={s.tagTitle}>{item.title}</span>
            <span className={s.tagPaw}><PawIcon /></span>
            <span className={s.tagMeta} data-joy={isThanks(item) ? '' : undefined}>
                {isThanks(item) || isSample(item) ? metaOf(item) : `${whoOf(item)} · ${metaOf(item)}`}
            </span>
            {!isThanks(item) && !isPending(item) && planksOf(item) < BRIDGE && <Bar planks={planksOf(item)} />}
        </button>
    </li>
);

// samples: 떠 있는 섬이 예시뿐일 때
export const State = ({ status, samples = false, onRetry, onAsk }) => {
    if (status === 'loading') return <p className={s.stateText} role="status">{ISLAND.fetching}</p>;
    if (status === 'error') {
        return (
            <div className={s.state} role="status">
                <p className={s.stateText}>{ISLAND.error}</p>
                <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={onRetry}>다시 불러오기</button>
            </div>
        );
    }
    return (
        <div className={s.state}>
            <p className={s.stateTitle}>{samples ? ISLAND.sampleTitle : ISLAND.emptyTitle}</p>
            <p className={s.stateText}>{samples ? ISLAND.sampleText : ISLAND.emptyText}</p>
            {onAsk && <button type="button" className={`${ui.btn} ${ui.btnPrimary}`} onClick={(e) => onAsk(e.currentTarget)}>기도 부탁하기</button>}
        </div>
    );
};

const IslandList = ({ status, items, didPray, onOpen, onRetry, onAsk }) => (
    <section className={s.list} aria-labelledby="prayer-list-title">
        <div className={s.listInner}>
            <h1 id="prayer-list-title" className={s.listTitle} tabIndex={-1}>{ISLAND.title}</h1>
            <p className={s.listLead}>{ISLAND.lead.map((line) => <Fragment key={line}><span>{line}</span> </Fragment>)}</p>
            {items.length > 0 && items.every(isSample) && <p className={s.listNote}>{ISLAND.sampleLine}</p>}
            {items.length > 0 ? (
                <ul className={s.cards}>
                    {items.map((p) => <Card key={p.id} item={p} prayed={didPray(p.id)} onOpen={onOpen} />)}
                </ul>
            ) : <State status={status} onRetry={onRetry} onAsk={onAsk} />}
        </div>
    </section>
);

export default IslandList;
