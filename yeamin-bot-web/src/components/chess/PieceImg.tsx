import { pieceUrl } from '../../app/appearance';

/** A single piece image from the chosen set. `code` is like "wK" or "bN". */
export function PieceImg({ set, code, size = 24, className = '' }: { set: string; code: string; size?: number | string; className?: string }) {
    return (
        <span
            className={`piece-img ${className}`}
            style={{ backgroundImage: `url("${pieceUrl(set, code)}")`, fontSize: size }}
            aria-hidden="true"
        />
    );
}
