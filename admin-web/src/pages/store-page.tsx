import { Skeleton } from '../../../store-web/src/components/skeleton';
import { CourierPayouts } from '../components/courier-payouts';
import { SettingsForm } from '../components/settings-form';
import { Team } from '../components/team';
import { Zones } from '../components/zones';
import { deleteZone, saveSettings, saveZone } from '../features/store-api';
import { useStoreSettings } from '../features/use-store-settings';

export const StorePage = () => {
  const { store, pending, change } = useStoreSettings();

  if (!store) return <Skeleton />;

  return (
    <div className="columns">
      <SettingsForm
        settings={store.storeSettings}
        pending={pending}
        onSave={(settings) => void change(() => saveSettings(settings))}
      >
      </SettingsForm>
      <div>
        <Zones
          zones={store.deliveryZones}
          pending={pending}
          onSave={(neighborhood, feeCents) => void change(() => saveZone(neighborhood, feeCents))}
          onRemove={(neighborhood) => void change(() => deleteZone(neighborhood))}
        />
        <Team />
        <CourierPayouts />
      </div>
    </div>
  );
};
