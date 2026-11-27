import { db } from '@/lib/db';
import { adminSaveSettingsAction } from '@/lib/actions';
import { Alert } from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function AdminSettings({ searchParams }) {
  const sp = (await searchParams) || {};
  const { settings: s } = db();

  return (
    <>
      <Alert error={sp.error} ok={sp.ok} />

      <form action={adminSaveSettingsAction} style={{ display: 'grid', gap: 12 }}>
        <section className="card">
          <div className="section-title" style={{ margin: '0 0 8px' }}>
            Branding
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            <div>
              <label className="label" htmlFor="siteName">
                Site name
              </label>
              <input className="input" id="siteName" name="siteName" defaultValue={s.siteName} />
            </div>
            <div>
              <label className="label" htmlFor="tagline">
                Tagline
              </label>
              <input className="input" id="tagline" name="tagline" defaultValue={s.tagline} />
            </div>
            <div>
              <label className="label" htmlFor="notice">
                Notice bar
              </label>
              <input className="input" id="notice" name="notice" defaultValue={s.notice} />
            </div>
          </div>
        </section>

        <section className="card">
          <div className="section-title" style={{ margin: '0 0 8px' }}>
            Bonuses & limits
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label className="label" htmlFor="signupBonus">
                Signup bonus
              </label>
              <input
                className="input"
                id="signupBonus"
                name="signupBonus"
                type="number"
                defaultValue={s.signupBonus}
              />
            </div>
            <div>
              <label className="label" htmlFor="referralBonus">
                Referral bonus
              </label>
              <input
                className="input"
                id="referralBonus"
                name="referralBonus"
                type="number"
                defaultValue={s.referralBonus}
              />
            </div>
            <div>
              <label className="label" htmlFor="minDeposit">
                Min recharge
              </label>
              <input
                className="input"
                id="minDeposit"
                name="minDeposit"
                type="number"
                defaultValue={s.minDeposit}
              />
            </div>
            <div>
              <label className="label" htmlFor="minWithdraw">
                Min withdraw
              </label>
              <input
                className="input"
                id="minWithdraw"
                name="minWithdraw"
                type="number"
                defaultValue={s.minWithdraw}
              />
            </div>
            <div>
              <label className="label" htmlFor="minBet">
                Global min bet
              </label>
              <input
                className="input"
                id="minBet"
                name="minBet"
                type="number"
                defaultValue={s.minBet}
              />
            </div>
          </div>
        </section>

        <section className="card">
          <div className="section-title" style={{ margin: '0 0 8px' }}>
            Recharge instructions
          </div>
          <div>
            <label className="label" htmlFor="upiNote">
              Text shown on the recharge screen
            </label>
            <textarea className="input" id="upiNote" name="upiNote" rows={3} defaultValue={s.upiNote} />
          </div>
        </section>

        <section className="card">
          <div className="section-title" style={{ margin: '0 0 8px' }}>
            Switches
          </div>
          <label className="check-row">
            <input type="checkbox" name="depositEnabled" defaultChecked={s.depositEnabled} />
            <span>Recharge requests open</span>
          </label>
          <label className="check-row">
            <input type="checkbox" name="withdrawEnabled" defaultChecked={s.withdrawEnabled} />
            <span>Withdraw requests open</span>
          </label>
          <label className="check-row">
            <input type="checkbox" name="maintenance" defaultChecked={s.maintenance} />
            <span>Maintenance mode banner on home</span>
          </label>
        </section>

        <button className="btn btn-gold" type="submit" style={{ padding: 14 }}>
          Save all settings
        </button>
      </form>

      <div className="card-flat" style={{ marginTop: 14 }}>
        <div className="muted" style={{ fontSize: 11.5, lineHeight: 1.6 }}>
          This platform uses virtual coins only. There is no real payment gateway, no cash-out and
          no automated deposit scanner — requests are approved by you from the Requests tab.
        </div>
      </div>
    </>
  );
}
