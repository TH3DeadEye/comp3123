const formatTime = (seconds) => new Date(seconds * 1000).toLocaleTimeString();

export default function TokenInspector({ decoded, now }) {
  const { header, payload, parts } = decoded;
  const secondsLeft = Math.max(0, Math.ceil((payload.exp * 1000 - now) / 1000));

  return (
    <section className="card">
      <div className="row">
        <h2>The JWT</h2>
        <span className={`badge ${secondsLeft <= 10 ? 'warn' : 'ok'}`}>expires in {secondsLeft}s</span>
      </div>

      <p className="token" aria-label="Raw token">
        <span className="part header">{parts[0]}</span>.<span className="part payload">{parts[1]}</span>.
        <span className="part signature">{parts[2]}</span>
      </p>

      <div className="grid two">
        <div>
          <h3 className="header-title">Header</h3>
          <pre>{JSON.stringify(header, null, 2)}</pre>
        </div>
        <div>
          <h3 className="payload-title">Payload (claims)</h3>
          <pre>{JSON.stringify(payload, null, 2)}</pre>
        </div>
      </div>

      <ul className="claims">
        <li><code>sub</code> subject, the user id</li>
        <li><code>iat</code> issued at {formatTime(payload.iat)}</li>
        <li><code>exp</code> expires at {formatTime(payload.exp)}</li>
      </ul>

      <p className="muted">
        <span className="swatch signature" /> The signature is <code>HMAC-SHA256(header.payload, secret)</code>.
        The browser can read the payload but cannot forge a valid signature without the server&apos;s secret.
      </p>
    </section>
  );
}
