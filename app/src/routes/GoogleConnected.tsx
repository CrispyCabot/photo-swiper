import { Link, useSearchParams } from 'react-router';

export function GoogleConnected() {
  const [params] = useSearchParams();
  const ok = params.get('status') === 'connected';
  return (
    <section className="panel">
      <h1>{ok ? 'Google Photos is connected' : "Google Photos didn't connect"}</h1>
      <p>
        {ok
          ? 'If you started in the Photo Swiper app, close this tab and go back to it.'
          : 'Nothing was changed. Go back to Photo Swiper and try connecting again.'}
      </p>
      <Link className="btn btn--primary" to="/batch">
        {ok ? 'Pick a batch' : 'Back to Photo Swiper'}
      </Link>
    </section>
  );
}
