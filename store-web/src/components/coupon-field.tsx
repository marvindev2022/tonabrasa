import { useCoupon } from '../features/use-coupon';

export const CouponField = ({ code, setCode, coupon, error, apply }: ReturnType<typeof useCoupon>) => (
  <>
    <div className="coupon-field">
      <label className="field">
        Cupom
        <input value={code} maxLength={20} onChange={(event) => setCode(event.target.value.toUpperCase())} />
      </label>
      <button type="button" className="button secondary" disabled={!code.trim()} onClick={() => void apply()}>
        Aplicar
      </button>
    </div>
    {error && <p className="error">{error}</p>}
    {coupon && (
      <p className="success">
        {coupon.title}: {coupon.percent}% de desconto
      </p>
    )}
  </>
);
