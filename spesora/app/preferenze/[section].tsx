import { Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../src/features/navigation';
import { useState } from 'react';
import { prioritiesOf } from '../../src/core/domain/profile';
import type { UserProfile } from '../../src/core/domain/types';
import type { ReplanMode } from '../../src/features/app/SpesoraService';
import { useActionSheet } from '../../src/ui/ActionSheet';
import { LOADER_TEXT, withLoader } from '../../src/ui/loader/loaderBus';
import { toast } from '../../src/ui/toast';
import { DEFAULT_NOTIFICATION_SETTINGS } from '../../src/core/notifications/schedule';
import { useApp } from '../../src/features/app/AppProvider';
import type { OnboardingDraft } from '../../src/features/onboarding/draft';
import { STEPS } from '../../src/features/onboarding/registry';
import { Button } from '../../src/ui/Button';
import { Notice } from '../../src/ui/Notice';
import { Screen } from '../../src/ui/Screen';
import { Text } from '../../src/ui/Text';
import { colors } from '../../src/theme/tokens';
import { useT } from '../../src/i18n';

export default function EditPreference() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const { snapshot, run } = useApp();
  const { t } = useT();
  const sheet = useActionSheet();
  const def = STEPS.find((s) => s.id === section && s.editable);
  // le priorità dei profili precedenti arrivano già dedotte dalle risposte di prima (stile della settimana, obiettivo)
  const [draft, setDraft] = useState<OnboardingDraft | null>(() =>
    snapshot?.profile
      ? {
          profile: section === 'priorita' ? { ...snapshot.profile, priorities: prioritiesOf(snapshot.profile) } : snapshot.profile,
          shoppingFrequency: snapshot.profile.shoppingDays.length,
          pantry: {},
          notifications: snapshot.notificationSettings ?? DEFAULT_NOTIFICATION_SETTINGS,
        }
      : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!def || !draft) return <Screen edges={['bottom']}>{null}</Screen>;

  // «Salva e aggiorna il piano», «Salva senza aggiornare» o, se cambiano solo gli orari, salvataggio diretto
  const apply = async (mode: ReplanMode) => {
    setBusy(true);
    const work = () => run((s, today) => s.updateProfile(draft.profile, today, mode));
    const result = mode === 'update' ? await withLoader(LOADER_TEXT.regenerate, work) : await work();
    setBusy(false);
    if (result === undefined) return; // errore già mostrato, le risposte restano sullo schermo
    if (mode === 'update') toast(t('profile:edit.replanned'));
    else if (result.conflicts > 0) toast(t('profile:edit.savedConflicts', { count: result.conflicts }), 'warning');
    else toast(t('profile:edit.saved'));
    goBack('/impostazioni');
  };

  const save = () => {
    const problem = def.validate?.(draft, true) ?? null;
    if (problem) return setError(problem);
    // cambia solo l'orario dei pasti (o niente): nessuna ricetta cambia, si salva senza chiedere
    if (!snapshot?.profile || !plansDiffer(snapshot.profile, draft.profile)) return void apply('times');
    // tre scelte esplicite; «Annulla» (in fondo al foglio) chiude senza salvare nulla
    sheet.open(
      t('profile:replan.title'),
      [
        { label: t('profile:replan.update'), onPress: () => void apply('update') },
        { label: t('profile:replan.keep'), onPress: () => void apply('keep') },
      ],
      t('profile:replan.text'),
    );
  };

  return (
    <Screen edges={['bottom']} footer={<Button label={t('profile:edit.save')} onPress={save} loading={busy} />}>
      <Stack.Screen options={{ title: t('profile:edit.title') }} />
      <Text variant="title">{def.title}</Text>
      {def.subtitle ? (
        <Text variant="body" color={colors.inkSoft}>
          {def.subtitle}
        </Text>
      ) : null}
      <def.Component
        inProfile
        draft={draft}
        setDraft={(fn) => {
          setError(null);
          setDraft((d) => (d ? fn(d) : d));
        }}
      />
      {error ? <Notice tone="warning" text={error} /> : null}
      {sheet.element}
    </Screen>
  );
}

/** Le risposte cambiano la scelta delle ricette? (gli orari dei pasti da soli no) */
function plansDiffer(a: UserProfile, b: UserProfile): boolean {
  const strip = (p: UserProfile) => ({ ...p, days: p.days.map((d) => d.maxMinutes) });
  return JSON.stringify(strip(a)) !== JSON.stringify(strip(b));
}
