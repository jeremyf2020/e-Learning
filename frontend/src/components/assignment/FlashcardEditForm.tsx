import React from 'react';
import type { Flashcard } from '../../types';

interface FlashcardEditFormProps {
    cards: Flashcard[];
    setCards: React.Dispatch<React.SetStateAction<Flashcard[]>>;
    onSave: () => void;
    onCancel: () => void;
    saving: boolean;
}

export default function FlashcardEditForm({ cards, setCards, onSave, onCancel, saving }: FlashcardEditFormProps) {
    const updateCard = (ci: number, field: 'front' | 'back', value: string) => {
        const updated = [...cards];
        updated[ci][field] = value;
        setCards(updated);
    };

    const removeCard = (ci: number) => {
        setCards(cards.filter((_, i) => i !== ci));
    };

    const addCard = () => {
        setCards([...cards, { front: '', back: '' }]);
    };

    return (
        <div>
            {cards.map((card, ci) => (
                <div key={ci} className="card mb-3">
                    <div className="card-body">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <strong>Card {ci + 1}</strong>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => removeCard(ci)}>Remove</button>
                        </div>
                        <div className="mb-2">
                            <label className="form-label small text-muted mb-0">Front (Question/Term)</label>
                            <input className="form-control" value={card.front} onChange={e => updateCard(ci, 'front', e.target.value)} />
                        </div>
                        <div>
                            <label className="form-label small text-muted mb-0">Back (Answer/Definition)</label>
                            <input className="form-control" value={card.back} onChange={e => updateCard(ci, 'back', e.target.value)} />
                        </div>
                    </div>
                </div>
            ))}
            <button className="btn btn-outline-primary mb-3" onClick={addCard}>+ Add Card</button>
            <div className="d-flex gap-2 mb-3">
                <button className="btn btn-success" onClick={onSave} disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
            </div>
        </div>
    );
}
