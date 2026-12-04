import { useEffect, useState } from 'react';
import type { PickerAccess } from '../sources/PickerAccess.js';
import type { PickerConnection } from '../sources/PickerConnection.js';

export function SourceConnection({ picker, name }: { picker: PickerAccess; name: string }) {
  const [connection, setConnection] = useState<PickerConnection | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    picker.connection().then(setConnection, () => setConnection(null));
  }, [picker]);

  if (connection !== 'connected') return null;

  async function disconnect() {
    setBusy(true);
    try {
      await picker.disconnect();
      setConnection('disconnected');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2>{name}</h2>
      <p className="muted">Connected. Disconnecting removes Photo Swiper's access to {name} until you connect again.</p>
      <button type="button" className="btn" disabled={busy} onClick={() => void disconnect()}>
        Disconnect {name}
      </button>
    </section>
  );
}
