import { Link } from 'react-router-dom';
import { House, Swords } from 'lucide-react';
import { usePageMeta } from '../usePageMeta';
import { PieceImg } from '../../components/chess/PieceImg';
import './NotFoundPage.css';

export function NotFoundPage() {
    usePageMeta({ title: 'Page not found — Yeamin Chess Bot', noindex: true });

    return (
        <main className="nf-root">
            <div className="nf-board" aria-hidden="true">
                {Array.from({ length: 16 }, (_, i) => (
                    <span key={i} className={(Math.floor(i / 4) + i) % 2 === 0 ? 'nf-l' : 'nf-d'} />
                ))}
                <span className="nf-king"><PieceImg set="cburnett" code="wK" size="100%" /></span>
            </div>
            <p className="nf-code">404</p>
            <h1 className="nf-title">This square is empty</h1>
            <p className="nf-text">The page you’re looking for doesn’t exist. Maybe it was captured.</p>
            <div className="nf-actions">
                <Link to="/play" className="nf-btn nf-primary"><Swords size={18} aria-hidden="true" /> Play a game</Link>
                <Link to="/" className="nf-btn"><House size={18} aria-hidden="true" /> Home</Link>
            </div>
        </main>
    );
}
