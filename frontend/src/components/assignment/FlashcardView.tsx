import React, { useState } from 'react';
import type { Flashcard } from '../../types';

interface FlashcardViewProps {
    cards: Flashcard[];
}

export default function FlashcardView({ cards }: FlashcardViewProps) {
    const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());

    const toggleCard = (index: number) => {
        setFlippedCards(prev => {
            const next = new Set(prev);
            if (next.has(index)) next.delete(index); else next.add(index);
            return next;
        });
    };

    return (
        <>
            <style>{`
                .flip-card { perspective: 800px; cursor: pointer; min-height: 180px; }
                .flip-card-inner {
                position: relative; width: 100%; height: 100%; min-height: 180px;
                transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
                transform-style: preserve-3d;
                }
                .flip-card.flipped .flip-card-inner { transform: rotateY(180deg); }
                .flip-card-front, .flip-card-back {
                position: absolute; inset: 0; backface-visibility: hidden;
                border-radius: 0.375rem; display: flex; flex-direction: column;
                align-items: center; justify-content: center; padding: 1.5rem;
                text-align: center;
                }
                .flip-card-front { background: #fff; border: 1px solid #dee2e6; }
                .flip-card-back {
                background: var(--el-gradient);
                color: #fff; transform: rotateY(180deg); border: none;
                }
                .flip-card:hover .flip-card-inner { box-shadow: 0 4px 15px rgba(0,0,0,0.15); }
            `}</style>
            <div className="row g-3">
                {cards.map((card, ci) => (
                    <div key={ci} className="col-md-6">
                        <div
                            className={`flip-card${flippedCards.has(ci) ? ' flipped' : ''}`}
                            onClick={() => toggleCard(ci)}
                        >
                            <div className="flip-card-inner">
                                <div className="flip-card-front">
                                    <small className="text-muted mb-2">Card {ci + 1}</small>
                                    <h5 className="mb-2">{card.front}</h5>
                                    <small className="text-muted">(click to flip)</small>
                                </div>
                                <div className="flip-card-back">
                                    <small style={{ opacity: 0.8 }} className="mb-2">Answer</small>
                                    <p className="mb-2" style={{ fontSize: '1.1rem' }}>{card.back}</p>
                                    <small style={{ opacity: 0.7 }}>(click to flip back)</small>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </>
    );
}
