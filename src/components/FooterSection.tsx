import { useState, type FormEvent } from 'react';
import { ASSETS, COLORS, type FlavourKey } from '../lib/flavours';

interface FooterSectionProps {
  isMobile: boolean;
  onScrollToSection: (idx: number) => void;
  onSelectFlavour: (flavour: FlavourKey) => void;
}

export function FooterSection({
  isMobile,
  onScrollToSection,
  onSelectFlavour,
}: FooterSectionProps) {
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@') || !trimmed.includes('.')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setErrorMsg('');
    setSubscribedEmail(trimmed);
    setEmail('');
  };

  return (
    <footer
      aria-label="Site footer"
      style={{
        position: 'relative',
        zIndex: 2,
        backgroundColor: COLORS.surfaceAlt,
        borderTop: `1px solid ${COLORS.hairline}`,
        color: COLORS.ink,
        pointerEvents: 'auto',
        padding: isMobile ? '48px 20px 36px' : '64px 56px 40px',
      }}
    >
      <div
        style={{
          maxWidth: '1328px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.45fr 1fr 1fr 1fr',
          gap: isMobile ? '36px' : '48px',
        }}
      >
        {/* Brand & Newsletter */}
        <div>
          <div
            style={{
              fontFamily: '"Anton", sans-serif',
              fontSize: '30px',
              lineHeight: 1,
              marginBottom: '14px',
            }}
          >
            NOON&amp;CO
          </div>
          <p
            style={{
              fontFamily: '"Newsreader", serif',
              fontSize: '16px',
              lineHeight: 1.55,
              color: COLORS.muted,
              margin: '0 0 22px 0',
              maxWidth: '380px',
            }}
          >
            Daylight-crafted sparkling botanical sodas pressed from real orchard fruit and alpine mineral water.
          </p>

          {/* Botanical studio flatlay strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              marginBottom: '24px',
            }}
          >
            <img
              src={ASSETS.botanicalsPhoto}
              alt="Fresh halved guava, sliced white peach, crystal ice, and lime wedges on white stone"
              referrerPolicy="no-referrer"
              style={{
                width: '92px',
                height: '69px',
                objectFit: 'cover',
                borderRadius: '10px',
                border: `1px solid ${COLORS.hairline}`,
                flexShrink: 0,
              }}
            />
            <div
              style={{
                fontFamily: '"Archivo Narrow", sans-serif',
                fontSize: '12px',
                fontWeight: 600,
                lineHeight: 1.45,
                letterSpacing: '0.04em',
                color: COLORS.muted,
              }}
            >
              HARVEST LOT #18 · COLD PRESSED DAILY
              <div style={{ color: COLORS.ink, marginTop: '2px' }}>
                0G ADDED SUGAR · VEGAN · GLUTEN FREE
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <label
              htmlFor="newsletter-email"
              style={{
                display: 'block',
                fontFamily: '"Archivo Narrow", sans-serif',
                fontSize: '12px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                color: COLORS.ink,
                marginBottom: '8px',
              }}
            >
              SEASONAL DROP DISPATCH
            </label>
            <div style={{ display: 'flex', gap: '8px', maxWidth: '400px' }}>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                style={{
                  flex: 1,
                  height: '44px',
                  padding: '0 14px',
                  borderRadius: '9999px',
                  border: `1px solid ${COLORS.hairline}`,
                  backgroundColor: COLORS.stage,
                  color: COLORS.ink,
                  fontFamily: '"Newsreader", serif',
                  fontSize: '15px',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                style={{
                  height: '44px',
                  padding: '0 20px',
                  borderRadius: '9999px',
                  border: 'none',
                  backgroundColor: COLORS.ink,
                  color: COLORS.stage,
                  fontFamily: '"Anton", sans-serif',
                  fontSize: '14px',
                  letterSpacing: '0.04em',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              >
                JOIN LIST
              </button>
            </div>
            {errorMsg && (
              <div
                style={{
                  marginTop: '8px',
                  fontFamily: '"Newsreader", serif',
                  fontSize: '13px',
                  color: COLORS.coral,
                }}
              >
                {errorMsg}
              </div>
            )}
            {subscribedEmail && (
              <div
                style={{
                  marginTop: '8px',
                  fontFamily: '"Newsreader", serif',
                  fontSize: '14px',
                  color: COLORS.emerald,
                }}
              >
                {subscribedEmail} added — we&apos;ll send our next seasonal press note.
              </div>
            )}
          </form>
        </div>

        {/* Column 1: Shop */}
        <div>
          <h3
            style={{
              fontFamily: '"Archivo Narrow", sans-serif',
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              color: COLORS.muted,
              margin: '0 0 16px 0',
            }}
          >
            FLAVOURS &amp; CASES
          </h3>
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontFamily: '"Newsreader", serif',
              fontSize: '16px',
            }}
          >
            <li>
              <button
                type="button"
                onClick={() => {
                  onScrollToSection(0);
                  onSelectFlavour('peach');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: COLORS.ink,
                  font: 'inherit',
                  cursor: 'pointer',
                }}
              >
                White Peach &amp; Ginger
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onScrollToSection(0);
                  onSelectFlavour('guava');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: COLORS.ink,
                  font: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Pink Guava &amp; Lime
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onScrollToSection(3)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: COLORS.ink,
                  font: 'inherit',
                  cursor: 'pointer',
                }}
              >
                6 / 12 / 24-Pack Cases
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onScrollToSection(1)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: COLORS.ink,
                  font: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Nutrition &amp; Ingredients
              </button>
            </li>
          </ul>
        </div>

        {/* Column 2: Stockists */}
        <div>
          <h3
            style={{
              fontFamily: '"Archivo Narrow", sans-serif',
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              color: COLORS.muted,
              margin: '0 0 16px 0',
            }}
          >
            COLD CASE STOCKISTS
          </h3>
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontFamily: '"Newsreader", serif',
              fontSize: '16px',
              color: COLORS.ink,
            }}
          >
            <li>San Francisco · Tartine Pantry</li>
            <li>Los Angeles · Canyon Provisions</li>
            <li>New York · Happier Grocery</li>
            <li>London · Pophams Deli</li>
          </ul>
        </div>

        {/* Column 3: Studio & Care */}
        <div>
          <h3
            style={{
              fontFamily: '"Archivo Narrow", sans-serif',
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              color: COLORS.muted,
              margin: '0 0 16px 0',
            }}
          >
            DAYLIGHT CANNERY
          </h3>
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontFamily: '"Newsreader", serif',
              fontSize: '16px',
              color: COLORS.ink,
            }}
          >
            <li>Cold-Pressed Process</li>
            <li>Wholesale Inquiries</li>
            <li>hello@noonbeverage.co</li>
            <li>@noonandco</li>
          </ul>
        </div>
      </div>

      {/* Bottom copyright row */}
      <div
        style={{
          maxWidth: '1328px',
          margin: isMobile ? '36px auto 0' : '48px auto 0',
          paddingTop: '20px',
          borderTop: `1px solid ${COLORS.hairline}`,
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between',
          gap: '12px',
          fontFamily: '"Archivo Narrow", sans-serif',
          fontSize: '12px',
          fontWeight: 600,
          letterSpacing: '0.04em',
          color: COLORS.muted,
        }}
      >
        <span>© 2026 NOON &amp; CO BEVERAGE CO. ALL RIGHTS RESERVED.</span>
        <span>COLD-PRESSED BOTANICAL SODA · 330 ML ALUMINUM</span>
      </div>
    </footer>
  );
}
