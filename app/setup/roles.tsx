import { router } from 'expo-router';
import { View } from 'react-native';
import { balanceTotals, suggestedWolves, validateSetup, type SetupProblem } from '@/engine/setup';
import { deckWarnings } from '@/packs/werewolves/deckCheck';
import { deckSize } from '@/packs/werewolves/presets';
import { ROLE_GROUPS, ROLES } from '@/packs/werewolves/roles';
import { useGame } from '@/state/GameStore';
import { BalanceScale } from '@/ui/BalanceScale';
import { DeckPicker } from '@/ui/DeckPicker';
import { Button, Panel, RoleCard, Screen, StepButton, TopBar, Txt } from '@/ui/kit';
import { color, radius, space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

const lookup = (id: string) => ROLES.find((r) => r.id === id);

/** The deck: in Classic mode the cards the app picked, in Custom mode every role with its own + and −. */
export default function Roles() {
  const { t, role } = useNames();
  const { draft, updateDraft, beginDeal } = useGame();
  const editable = draft.mode === 'custom';
  const count = (id: string) => draft.roles.find((r) => r.roleId === id)?.count ?? 0;
  const setCount = (id: string, n: number) => {
    const rest = draft.roles.filter((r) => r.roleId !== id);
    updateDraft({ roles: n > 0 ? [...rest, { roleId: id, count: n }] : rest });
  };
  const problems = validateSetup(draft.players, draft.roles, lookup);
  const warnings = editable ? deckWarnings(draft.roles) : [];
  const cards = draft.roles.reduce((s, r) => s + r.count, 0);
  const { balance } = balanceTotals(draft.roles, lookup);
  const problemText = (p: SetupProblem) => {
    switch (p.kind) {
      case 'tooManyCopies':
        return t('custom.problem.tooManyCopies', { role: role(p.roleId) });
      case 'tooFewCopies':
        return t('custom.problem.tooFewCopies', { role: role(p.roleId), min: p.minimum });
      case 'missingPartner':
        return t('custom.problem.missingPartner', { role: role(p.roleId), partner: role(p.requires) });
      default:
        return t(`custom.problem.${p.kind}`);
    }
  };
  const card = (id: string) => {
    const def = lookup(id);
    return <RoleCard face="revealed" roleId={id} roleName={role(id).toUpperCase()} team={def?.team} />;
  };

  return (
    <Screen
      top={<TopBar title={t('custom.title')} backLabel={t('common.back')} onBack={() => router.back()} />}
      bottom={
        <Button
          label={t('common.continue')}
          disabled={problems.length > 0}
          onPress={() => {
            beginDeal();
            router.push('/deal');
          }}
        />
      }
    >
      <Panel style={{ alignItems: 'center', gap: space.md }}>
        <Txt style={[text.buttonLarge, { color: cards === draft.players ? color.textGold : color.textAccent }]}>
          {t('custom.count', { chosen: cards, players: draft.players }).toUpperCase()}
        </Txt>
        <BalanceScale balance={balance} wolvesLabel={t('custom.scaleWolves')} villageLabel={t('custom.scaleVillage')} />
        <Txt variant="small" tone="muted" center>
          {t('custom.balance', {
            score: balance > 0 ? `+${balance}` : balance,
            verdict: t(balance > 0 ? 'custom.balanceVillage' : balance < 0 ? 'custom.balanceWolves' : 'custom.balanceEven'),
          })}
          {'\n'}
          {t('custom.suggested', { wolves: suggestedWolves(draft.players) })}
        </Txt>
      </Panel>
      {editable && (
        <DeckPicker
          roles={draft.roles}
          canSave={cards > 0 && problems.length === 0}
          onPick={(roles) => updateDraft({ roles, players: deckSize(roles) })}
        />
      )}
      {problems.length > 0 && cards > 0 && (
        <Panel>
          <Txt variant="label" tone="accent">
            {t('custom.problems')}
          </Txt>
          {problems.map((p, i) => (
            <Txt key={i} variant="small">
              • {problemText(p)}
            </Txt>
          ))}
        </Panel>
      )}
      {warnings.length > 0 && (
        <Panel style={{ borderColor: color.textGold }}>
          <Txt variant="label" tone="gold">
            {t('custom.warnings')}
          </Txt>
          {warnings.map((w) => (
            <Txt key={w} variant="small">
              • {t(`custom.warning.${w}`)}
            </Txt>
          ))}
        </Panel>
      )}
      {!editable && (
        <View style={styles.grid}>
          {draft.roles.map((r) => (
            <View key={r.roleId}>
              {card(r.roleId)}
              {r.count > 1 && <CopiesBadge label={t('custom.copies', { n: r.count })} />}
            </View>
          ))}
        </View>
      )}
      {editable &&
        ROLE_GROUPS.map((g) => (
          <View key={g} style={{ gap: space.md }}>
            <Txt variant="buttonMedium" tone="gold">
              {t(`custom.groups.${g}`)}
            </Txt>
            <View style={styles.grid}>
              {ROLES.filter((r) => r.group === g).map((r) => {
                const n = count(r.id);
                const max = r.copies === 'unlimited' ? draft.players : r.copies;
                return (
                  <View key={r.id} style={{ width: 100, gap: space.xs }}>
                    <View style={{ opacity: n > 0 ? 1 : 0.45 }}>
                      {card(r.id)}
                      <View style={styles.score}>
                        <Txt variant="small" style={{ fontSize: 11, lineHeight: 14, color: color.textGold }}>
                          {r.score > 0 ? `+${r.score}` : r.score}
                        </Txt>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <StepButton
                        glyph="−"
                        size={30}
                        label={`${t('common.minus')}: ${role(r.id)}`}
                        disabled={n <= 0}
                        onPress={() => setCount(r.id, Math.max(0, n - 1))}
                      />
                      <Txt variant="option" tone={n > 0 ? 'primary' : 'muted'}>
                        {n}
                      </Txt>
                      <StepButton
                        glyph="+"
                        size={30}
                        label={`${t('common.plus')}: ${role(r.id)}`}
                        disabled={n >= max}
                        onPress={() => setCount(r.id, Math.min(max, n + 1))}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
    </Screen>
  );
}

function CopiesBadge({ label }: { label: string }) {
  return (
    <View
      style={{
        position: 'absolute',
        top: -8,
        end: -8,
        minWidth: 34,
        height: 26,
        paddingHorizontal: 6,
        borderRadius: radius.full,
        backgroundColor: color.buttonFace,
        borderWidth: 2,
        borderColor: color.buttonInk,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt style={[text.buttonMedium, { fontSize: 13, color: color.textGold }]}>{label}</Txt>
    </View>
  );
}

const styles = {
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, justifyContent: 'center' } as const,
  score: {
    position: 'absolute',
    top: 4,
    start: 4,
    paddingHorizontal: 5,
    borderRadius: radius.full,
    backgroundColor: color.buttonInk,
  } as const,
};
