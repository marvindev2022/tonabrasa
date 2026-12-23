import { openingLines } from '../features/opening-hours';
import { StoreInfo } from '../features/store-info';

export const ClosedNotice = ({ info }: { info: StoreInfo | null }) => {
  if (!info || info.open) return null;
  return (
    <div className="closed" role="status">
      <b>Loja fechada no momento.</b>
      {!info.paused && info.hours && (
        <p>
          {openingLines(info.hours).join(' · ')}
        </p>
      )}
    </div>
  );
};
