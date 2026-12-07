import { useAuth } from './AuthProvider';

export function AuthDialog({ onClose }: { onClose: () => void }) {
  const { logout, account } = useAuth();

  return <div className="modal-layer" role="presentation">
    <div className="modal-backdrop" onClick={onClose} />
    <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <button className="modal-close" type="button" onClick={onClose} aria-label="Close dialog">×</button>
      <span className="section-kicker">FIELDNOTES / ACCOUNT</span>
      <h2 id="modalTitle">Your account.</h2>
      <p>{account?.email}</p>
      <div className="modal-actions">
        <button className="action-button secondary" type="button" onClick={onClose}>CLOSE</button>
        <button className="action-button" type="button" onClick={() => void logout().catch(() => undefined).finally(onClose)}>SIGN OUT</button>
      </div>
    </div>
  </div>;
}
