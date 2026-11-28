import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import {
  addDays,
  capitalize,
  formatLongDate,
  formatShortDate,
  minutesToHHMM,
  weekdayOf,
  weekdayShort,
} from "../../src/core/domain/dates";
import { mealIngredientStatus, toStock } from "../../src/core/domain/pantry";
import { prepAheadOf, prepAheadShort } from "../../src/core/domain/prepAhead";
import type { PlannedMeal } from "../../src/core/domain/types";
import { catalogIndex, useApp } from "../../src/features/app/AppProvider";
import type { AppSnapshot } from "../../src/features/app/SpesoraService";
import { useMealActions } from "../../src/features/meals/useMealActions";
import { EMPTY } from "../../src/i18n/assistant";
import { useT } from "../../src/i18n";
import { recipeName } from "../../src/i18n/content";
import { formatLocale } from "../../src/core/domain/locale";
import { MEAL_LABELS, mealInSentence } from "../../src/i18n/labels";
import {
  colors,
  mealInk,
  mealTone,
  radius,
  shadow,
  space,
} from "../../src/theme/tokens";
import { Button } from "../../src/ui/Button";
import { LOADER_TEXT, withLoader } from "../../src/ui/loader/loaderBus";
import { MinaMascot } from "../../src/ui/mascot/Mina";
import { RATIO as MINA_RATIO } from "../../src/ui/mascot/mina2/Mina2";
import {
  AppHeader,
  Banner,
  HeaderIcon,
  InfoNote,
  PhotoButton,
} from "../../src/ui/mina/kit";
import {
  BasketLeaves,
  CalendarMark,
  CartMark,
  CURVE,
  PhotoCurve,
  Sparkle,
  TileWave,
  Underline,
  WelcomeBackdrop,
} from "../../src/ui/mina/HomeArt";
import { RecipeImage } from "../../src/ui/RecipeImage";
import { Reveal } from "../../src/ui/Reveal";
import { Screen } from "../../src/ui/Screen";
import { Pulse } from "../../src/ui/Pulse";
import { Squish } from "../../src/ui/Squish";
import { Text } from "../../src/ui/Text";
import { useReducedMotion } from "../../src/ui/useReducedMotion";

/*
 * Oggi (Home, riproduzione della reference approvata). Dall'alto in basso, sempre in quest'ordine:
 *   1. intestazione (logo, notifiche, impostazioni)
 *   2. banner verde ondulato di benvenuto con Mina 2.0
 *   3. foto grande del pasto con il bordo curvo e «Cucina ora»
 *   4. riga compatta degli ingredienti (disponibili o mancanti)
 *   5–6. accessi rapidi alla settimana e alla lista della spesa
 * Sotto, solo quando servono: avvisi, preparazioni per domani, pasti da confermare.
 * Stessi dati e stesse azioni di prima: cambia la composizione, non la logica.
 */

const native = Platform.OS !== "web";

function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/** Prossimo pasto da cucinare: oggi se ancora in tempo, altrimenti il primo dei giorni seguenti. */
function pickNextMeal(snap: AppSnapshot): PlannedMeal | null {
  const planned = snap.meals.filter(
    (m) => m.status === "planned" && m.date >= snap.today,
  );
  const now = nowMinutes();
  return (
    planned.find((m) => m.date > snap.today || m.timeMinutes + 60 >= now) ??
    null
  );
}

type Trip = AppSnapshot["shopping"]["trips"][number];

export default function Today() {
  const { snapshot } = useApp();
  const { t } = useT();
  const actions = useMealActions();
  const { width } = useWindowDimensions();
  if (!snapshot?.profile) return <HomeSkeleton />;
  const snap = snapshot;
  const next = pickNextMeal(snap);
  const pending = snap.meals.filter(
    (m) =>
      m.status === "planned" &&
      (m.date < snap.today ||
        (m.date === snap.today && m.timeMinutes + 60 < nowMinutes())) &&
      m.id !== next?.id,
  );
  const todayTrip =
    snap.shopping.trips.find(
      (tr) => tr.date === snap.today && tr.lines.length > 0,
    ) ?? null;
  const nextTrip =
    snap.shopping.trips.find(
      (tr) => tr.date > snap.today && !tr.isInitial && tr.lines.length > 0,
    ) ?? null;
  const issuesToday = snap.issues.filter((i) => i.date === snap.today);
  const prepTonight = snap.meals
    .filter((m) => m.status === "planned" && m.date === addDays(snap.today, 1))
    .map((m) => ({ meal: m, recipe: catalogIndex.recipe(m.recipeId) }))
    .filter((x) => x.recipe && prepAheadOf(x.recipe));

  const hour = new Date().getHours();
  const hello = t(
    hour < 12
      ? "home:hello.morning"
      : hour < 18
        ? "home:hello.day"
        : "home:hello.evening",
  );
  const nextRecipe = next ? catalogIndex.recipe(next.recipeId) : null;
  const finished = !next && snap.issues.length === 0;
  const recipeTitle = (id: string) => {
    const r = catalogIndex.recipe(id);
    return r ? recipeName(r) : "";
  };
  // reazione contestuale di Mina: un solo gesto all'apertura, poi resta ferma (toccandola fa un saltello)
  // sul banner Mina resta sempre allegra: «successo» a fine giornata, altrimenti il saluto. Gli ingredienti mancanti
  // li dice la riga «Ingredienti», non la faccia della mascotte.
  const minaPose = finished ? "success" : "welcome";
  // stato degli ingredienti del pasto protagonista (stima dalla dispensa)
  const statuses = next
    ? mealIngredientStatus(
        next,
        catalogIndex,
        toStock(snap.pantry),
        snap.staples,
        snap.profile?.portions,
      )
    : [];
  const toBuy = statuses.filter(
    (x) => x.status === "da_comprare" || x.status === "parziale",
  ).length;
  const toCheck = statuses.filter((x) => x.status === "qb_mancante").length;
  // gli ingredienti mancanti sono già nella spesa che arriva prima del pasto
  const trip = next
    ? (snap.shopping.trips.find(
        (tr) =>
          tr.date <= next.date &&
          tr.lines.length > 0 &&
          tr.lines.some((l) => l.uses.some((u) => u.date === next.date)),
      ) ?? todayTrip)
    : todayTrip;

  // larghezza reale delle card (stessi margini della pagina, massimo 640 come il contenitore)
  const cardW = Math.min(width - 2 * PAGE_PAD, 640);
  const subtitle = !next
    ? t(snap.issues.length > 0 ? "home:sub.missingRecipes" : "home:sub.done")
    : next.date === snap.today
      ? t(`home:banner.today.${next.mealType}`)
      : next.date === addDays(snap.today, 1)
        ? t(`home:banner.tomorrow.${next.mealType}`)
        : t("home:sub.next");

  return (
    <Screen fill contentContainerStyle={styles.content} reveal={false}>
      {/* 1. intestazione: logo, notifiche, impostazioni (la data ora sta nel banner) */}
      <AppHeader
        right={
          <View style={styles.headIcons}>
            <HeaderIcon
              boxed
              icon="notifications-outline"
              label={t("home:header.notifications")}
              onPress={() => router.push("/notifiche")}
            />
            <HeaderIcon
              boxed
              icon="settings-outline"
              label={t("home:header.settings")}
              onPress={() => router.push("/impostazioni")}
            />
          </View>
        }
      />
      <View style={styles.stack}>
        {/* 2. banner verde ondulato con Mina 2.0 */}
        <Welcome
          width={cardW}
          today={snap.today}
          hello={hello}
          subtitle={subtitle}
          pose={minaPose}
        />
        {/* 3. foto grande del pasto con il bordo curvo */}
        <Reveal style={next ? styles.grow : undefined}>
          {next ? (
            <TodayHero
              meal={next}
              snap={snap}
              width={cardW}
              onMore={() => actions.openMenu(next)}
            />
          ) : (
            <EmptyHero snap={snap} />
          )}
        </Reveal>
        {/* 4. ingredienti: disponibili o mancanti (stima reale dalla dispensa) */}
        {next && nextRecipe ? (
          <Reveal index={1}>
            <IngredientsRow
              toBuy={toBuy}
              toCheck={toCheck}
              onPress={() =>
                toBuy > 0
                  ? router.push(trip ? `/spesa?trip=${trip.date}` : "/spesa")
                  : router.push(
                      `/ricetta/${nextRecipe.id}?mealId=${encodeURIComponent(next.id)}`,
                    )
              }
            />
          </Reveal>
        ) : null}
        {/* 5–6. accessi rapidi: settimana e lista della spesa */}
        <Reveal index={2}>
          <QuickTiles todayTrip={todayTrip} nextTrip={nextTrip} width={cardW} />
        </Reveal>
      </View>

      {issuesToday.length > 0 ? (
        <InfoNote
          tone="warning"
          text={t("home:issues", { message: issuesToday[0].message })}
        />
      ) : null}

      {prepTonight.map(({ meal, recipe }) => (
        <Banner
          key={meal.id}
          tone="green"
          icon={<Ionicons name="moon-outline" size={22} color={colors.green} />}
          text={t("home:prepTonight", {
            meal: mealInSentence(meal.mealType),
            what: prepAheadShort(prepAheadOf(recipe!)!),
          })}
          onPress={() =>
            router.push(
              `/ricetta/${recipe!.id}?mealId=${encodeURIComponent(meal.id)}`,
            )
          }
        />
      ))}

      {pending.length > 0 ? (
        <View style={styles.pending}>
          <Text variant="heading" style={styles.bold}>
            {t("home:pending.title")}
          </Text>
          <Text variant="small" color={colors.inkSoft}>
            {t("home:pending.note")}
          </Text>
          {pending.slice(0, 3).map((m) => (
            <View key={m.id} style={styles.pendingRow}>
              <Text variant="body" style={styles.flex}>
                {t("home:pending.meal", {
                  meal: MEAL_LABELS[m.mealType],
                  when:
                    m.date === snap.today
                      ? t("home:pending.today")
                      : t("home:pending.on", { date: formatShortDate(m.date) }),
                  name: recipeTitle(m.recipeId),
                })}
              </Text>
              <View style={styles.row}>
                <Button
                  compact
                  label={t("home:pending.cooked")}
                  onPress={() => void actions.cooked(m)}
                />
                <Button
                  compact
                  kind="secondary"
                  label={t("home:pending.no")}
                  accessibilityHint={t("home:pending.noHint")}
                  onPress={() => void actions.notFollowed(m, "skipped")}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      {actions.sheet}
    </Screen>
  );
}

/** Margine laterale della Home (la reference usa margini stretti: le card occupano quasi tutto lo schermo). */
const PAGE_PAD = space.md;
/** Larghezza stimata di «Cucina ora» (pulsante dell'app, misura compatta come nella reference) per decidere se sta accanto al titolo. */
const COOK_W = 146;
/** Larghezza stimata della riga «⏱ 20 min | 👥 2 porzioni» (corpo 14, ~0,5 em per carattere). */
const metaWidth = (a: string, b: string) =>
  2 * (17 + 4) + 13 + (a.length + b.length) * 7;

/** Righe stimate di un testo a capo per parole, con `perLine` caratteri per riga. */
function lineCount(text: string, perLine: number) {
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/)) {
    const need = used === 0 ? word.length : used + 1 + word.length;
    if (need <= perLine || used === 0) used = need;
    else {
      lines += 1;
      used = word.length;
    }
  }
  return lines;
}

/** Corpo del testo che sta in `width` con la parola più lunga intera (Nunito: ~0,5 em per carattere). */
function fitFont(
  text: string,
  width: number,
  max: number,
  min: number,
  em = 0.5,
) {
  const longest = Math.max(...text.split(/\s+/).map((w) => w.length));
  return Math.max(min, Math.min(max, Math.floor(width / (longest * em))));
}

/** Data breve del banner («Lun 23 nov»), nel formato della lingua. */
function shortToday(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return capitalize(
    d
      .toLocaleDateString(formatLocale(), {
        weekday: "short",
        day: "numeric",
        month: "short",
      })
      .replace(/\./g, "")
      .replace(",", ""),
  );
}

/**
 * 2. Banner di benvenuto (reference): fondo salvia con bordo superiore ondulato e onde in basso, a sinistra data,
 * saluto grande con i trattini arancioni e il sottotitolo sul pasto vero con il tratto arancione; a destra Mina 2.0
 * (borsetta) grande, appoggiata alla collina. Mina saluta una volta e resta sorridente: gli ingredienti mancanti li dice
 * la riga «Ingredienti» sotto la card, non la faccia della mascotte.
 */
function Welcome({
  width,
  today,
  hello,
  subtitle,
  pose,
}: {
  width: number;
  today: string;
  hello: string;
  subtitle: string;
  pose: string;
}) {
  const { t } = useT();
  const [peek, setPeek] = useState(0);
  // misure della reference: banner 900×312 unità, Mina ~300 unità di larghezza, testo da 50 unità dal bordo
  const k = width / 900;
  // Mina grande come nella reference (figura ~300×290 unità): il riquadro della mascotte ha margini vuoti propri, quindi
  // può sporgere dal banner senza che la figura esca (il banner non la ritaglia: solo il fondo è arrotondato)
  const mina = Math.round(Math.max(92, Math.min(150, 306 * k)));
  const minaH = mina * MINA_RATIO;
  const minHeight = Math.round(Math.max(312 * k, minaH * 0.84));
  const textW = width - 50 * k - mina - 26 * k;
  const helloSize = fitFont(hello, textW - 30, 40, 26, 0.6);
  return (
    <View
      style={[
        styles.welcome,
        { minHeight, paddingLeft: 50 * k, paddingRight: mina + 26 * k },
      ]}
    >
      <WelcomeBackdrop />
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${t("home:header.todayIs", { date: formatLongDate(today) })}. ${hello} ${subtitle}`}
      >
        <Text variant="small" color={colors.inkSoft} style={styles.wDate}>
          {shortToday(today)}
        </Text>
        <View style={styles.helloRow}>
          <Text
            variant="display"
            color={colors.greenDark}
            style={[
              styles.hello,
              { fontSize: helloSize, lineHeight: Math.round(helloSize * 1.08) },
            ]}
          >
            {hello}
          </Text>
          <Sparkle
            size={Math.round(helloSize * 0.62)}
            style={styles.helloSpark}
          />
        </View>
        <View style={styles.subWrap}>
          <Text variant="body" color={colors.greenDark} style={styles.wSub}>
            {subtitle}
          </Text>
          <Underline style={styles.wLine} />
        </View>
      </View>
      <MinaMascot
        pose={pose}
        size={mina}
        animated
        interactive
        glance={peek}
        onDone={() => setPeek(1)}
        style={[
          styles.wMina,
          { right: 26 * k, bottom: Math.round(22 * k - 0.09 * minaH) },
        ]}
        accessibilityLabel={t("home:mina.label")}
      />
      <Sparkle
        size={Math.round(64 * k)}
        style={[styles.wMinaSpark, { right: 6 * k, top: 30 * k }]}
      />
    </View>
  );
}

/**
 * 3. Il pasto protagonista (reference): foto a tutta larghezza in alto, poi la superficie della card che risale sulla
 * foto con un bordo curvo (alto a sinistra, più basso a destra). Sotto: etichetta del pasto, nome, tempo e porzioni,
 * «Cucina ora» a destra quando c'è spazio (altrimenti sotto il titolo). Preferita e altre azioni restano sulla foto.
 */
function TodayHero({
  meal,
  snap,
  width,
  onMore,
}: {
  meal: PlannedMeal;
  snap: AppSnapshot;
  width: number;
  onMore: () => void;
}) {
  const { run } = useApp();
  const { t } = useT();
  const recipe = catalogIndex.recipe(meal.recipeId);
  if (!recipe) return null;
  const name = recipeName(recipe);
  const when =
    meal.date === snap.today
      ? null
      : meal.date === addDays(snap.today, 1)
        ? t("home:hero.tomorrow")
        : formatShortDate(meal.date);
  const open = () =>
    router.push(`/ricetta/${recipe.id}?mealId=${encodeURIComponent(meal.id)}`);
  // «Cucina ora» apre la Modalità Cucina: un passaggio alla volta
  const cook = () =>
    router.push(`/cucina/${recipe.id}?mealId=${encodeURIComponent(meal.id)}`);
  const favorite = snap.favorites.has(recipe.id);
  const startAt = minutesToHHMM(
    Math.max(0, meal.timeMinutes - recipe.totalMinutes),
  );
  const k = width / 900;
  const pad = Math.round(Math.max(16, 44 * k));
  const minutes = `${recipe.totalMinutes} min`;
  const servings = t("home:hero.servings", { count: meal.servings });
  // titolo, tempo e porzioni a sinistra e «Cucina ora» a destra (come nella reference) se il titolo sta in 3 righe e la
  // riga dei tempi ci sta intera; altrimenti titolo a tutta larghezza e sotto tempi + pulsante
  const sideW = width - 2 * pad - COOK_W - space.md;
  const sideSize = fitFont(name, sideW, 23, 18);
  const side =
    sideW >= 140 &&
    lineCount(name, Math.floor(sideW / (sideSize * 0.5))) <= 3 &&
    metaWidth(minutes, servings) <= sideW;
  const fullSize = fitFont(name, width - 2 * pad, 23, 18);
  const size = side ? sideSize : fullSize;
  const chip = when
    ? `${MEAL_LABELS[meal.mealType]} · ${when}`
    : MEAL_LABELS[meal.mealType];
  const meta = (
    <View
      style={styles.meta}
      accessible
      accessibilityLabel={t("home:hero.meta", {
        minutes: recipe.totalMinutes,
        count: meal.servings,
        time: startAt,
      })}
    >
      <View style={styles.metaItem}>
        <Ionicons name="time-outline" size={17} color={colors.ink} />
        <Text variant="small" style={styles.metaText}>
          {minutes}
        </Text>
      </View>
      <View style={styles.metaSep} />
      <View style={styles.metaItem}>
        <Ionicons name="people-outline" size={17} color={colors.ink} />
        <Text variant="small" style={styles.metaText}>
          {servings}
        </Text>
      </View>
    </View>
  );
  const title = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("home:hero.open", { name })}
      onPress={open}
    >
      <Text
        variant="title"
        color={colors.greenDark}
        style={[
          styles.dish,
          { fontSize: size, lineHeight: Math.round(size * 1.18) },
        ]}
        numberOfLines={4}
      >
        {name}
      </Text>
    </Pressable>
  );
  const button = (
    <Button
      compact
      label={t("home:hero.cook")}
      iconRight="arrow-forward"
      onPress={cook}
    />
  );
  return (
    <View style={[styles.hero, { width }]}>
      {/* la foto ha l'altezza della reference come minimo e cresce sugli schermi alti (fino al doppio): lo spazio
          che avanza va al piatto, non resta vuoto in fondo alla pagina */}
      <View
        style={[
          styles.grow,
          { minHeight: CURVE.photo * k, maxHeight: CURVE.photo * k * 2 },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("home:hero.open", { name })}
          onPress={open}
          style={[styles.photoBox, styles.photoFill]}
        >
          {/* ritaglio che valorizza il piatto: leggermente ingrandito, così il piatto riempie la larghezza come nella reference */}
          <RecipeImage
            recipe={recipe}
            rounded={0}
            aspectRatio={null}
            style={styles.photo}
          />
        </Pressable>
        <Sparkle
          size={Math.round(70 * k)}
          flip
          style={[styles.abs, { left: 108 * k, top: 26 * k }]}
        />
        <View style={styles.photoActions}>
          <FavoriteButton
            on={favorite}
            name={name}
            onToggle={() =>
              void run((s) => s.toggleFavorite(recipe.id, !favorite))
            }
          />
          <PhotoButton
            icon="ellipsis-horizontal"
            label={t("home:hero.more")}
            onPress={onMore}
            color={colors.green}
          />
        </View>
        {/* superficie della card che risale sulla foto con il bordo curvo della reference */}
        <PhotoCurve width={width} />
      </View>
      <View
        style={[
          styles.heroBody,
          {
            marginTop: -(CURVE.photo - CURVE.content) * k,
            paddingHorizontal: pad,
          },
        ]}
      >
        <View
          style={[
            styles.mealChip,
            { backgroundColor: mealTone[meal.mealType] },
          ]}
        >
          <Text
            variant="small"
            color={mealInk[meal.mealType]}
            style={styles.chipText}
            numberOfLines={1}
          >
            {chip}
          </Text>
        </View>
        {side ? (
          <View style={styles.heroRow}>
            <View style={styles.heroText}>
              {title}
              {meta}
            </View>
            {button}
          </View>
        ) : (
          <>
            {title}
            <View style={styles.heroRowWrap}>
              {meta}
              {button}
            </View>
          </>
        )}
      </View>
    </View>
  );
}
/** Cuore sulla foto: preferita sì/no, con un piccolo rimbalzo quando si aggiunge (fermo con "Riduci movimento"). */
function FavoriteButton({
  on,
  name,
  onToggle,
}: {
  on: boolean;
  name: string;
  onToggle: () => void;
}) {
  const reduced = useReducedMotion();
  const { t } = useT();
  const [pop] = useState(() => new Animated.Value(1));
  const press = () => {
    if (!on && !reduced) {
      Animated.sequence([
        Animated.timing(pop, {
          toValue: 1.3,
          duration: 110,
          useNativeDriver: native,
        }),
        Animated.spring(pop, {
          toValue: 1,
          friction: 4,
          tension: 180,
          useNativeDriver: native,
        }),
      ]).start();
    }
    onToggle();
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(on ? "home:fav.remove" : "home:fav.add", { name })}
      accessibilityState={{ selected: on }}
      onPress={press}
      style={styles.heart}
      hitSlop={6}
    >
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Ionicons
          name={on ? "heart" : "heart-outline"}
          size={22}
          color={colors.danger}
        />
      </Animated.View>
    </Pressable>
  );
}

function EmptyHero({ snap }: { snap: AppSnapshot }) {
  const { run } = useApp();
  const { t } = useT();
  const done = snap.meals.some(
    (m) => m.date === snap.today && m.status !== "planned",
  );
  return (
    <View style={[styles.heroCard, styles.emptyHero]}>
      <View style={styles.emptyIcon}>
        <Ionicons
          name={done ? "checkmark-done" : "restaurant-outline"}
          size={28}
          color={colors.green}
        />
      </View>
      <Text variant="title" center>
        {t(done ? "home:empty.done" : "home:empty.none")}
      </Text>
      <Text variant="small" color={colors.inkSoft} center>
        {snap.issues.length > 0 ? EMPTY.noRecipes : t("home:empty.noMore")}
      </Text>
      <Button
        kind="secondary"
        label={t("action.regenerate")}
        onPress={() =>
          void withLoader(LOADER_TEXT.regenerate, () =>
            run((s, today) => s.regenerate(today)),
          )
        }
      />
    </View>
  );
}

/**
 * 4. Riga compatta degli ingredienti del pasto: cestino, «Ingredienti», stato vero (mancanti o tutto in casa, stima
 * dalla dispensa), spunta o numero dei mancanti. Apre la spesa se manca qualcosa, altrimenti gli ingredienti della ricetta.
 */
function IngredientsRow({
  toBuy,
  toCheck,
  onPress,
}: {
  toBuy: number;
  toCheck: number;
  onPress: () => void;
}) {
  const { t } = useT();
  const sub =
    toBuy > 0
      ? t("home:missing", { count: toBuy })
      : toCheck
        ? t("home:allGood.check", { count: toCheck })
        : t("home:allGood");
  const a11y = `${t("home:ingredients.title")}: ${sub}${toBuy > 0 && toCheck ? `, ${t("home:missing.check", { count: toCheck })}` : ""}. ${toBuy > 0 ? t("home:missing.open") : t("home:ingredients.openRecipe")}`;
  return (
    <Squish
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={styles.ingr}
    >
      <BasketLeaves size={40} />
      <View style={styles.flex}>
        <Text
          variant="heading"
          color={colors.greenDark}
          style={styles.ingrTitle}
          numberOfLines={1}
        >
          {t("home:ingredients.title")}
        </Text>
        <Text
          variant="small"
          color={toBuy > 0 ? colors.peachInk : colors.inkSoft}
          style={styles.ingrSub}
          numberOfLines={2}
        >
          {sub}
        </Text>
      </View>
      {toBuy > 0 ? (
        <View style={[styles.ingrMark, styles.ingrMissing]}>
          <Text variant="heading" color={colors.peachInk} style={styles.bold}>
            {String(toBuy)}
          </Text>
        </View>
      ) : (
        <View style={styles.ingrMark}>
          <Ionicons name="checkmark" size={22} color={colors.green} />
        </View>
      )}
      <Ionicons name="chevron-forward" size={20} color={colors.greenDark} />
    </Squish>
  );
}

/** 5–6. Accessi rapidi della reference: «La tua settimana» (pesca) e «Lista della spesa» (salvia), con l'onda in basso. */
function QuickTiles({
  todayTrip,
  nextTrip,
  width,
}: {
  todayTrip: Trip | null;
  nextTrip: Trip | null;
  width: number;
}) {
  const { t } = useT();
  const trip = todayTrip ?? nextTrip;
  const shopSub = todayTrip
    ? t("home:tiles.shopToday", { count: todayTrip.lines.length })
    : nextTrip
      ? t("home:tiles.shopNext", {
          count: nextTrip.lines.length,
          day: `${weekdayShort(weekdayOf(nextTrip.date))} ${Number(nextTrip.date.slice(8))}`,
        })
      : t("home:tiles.nothing");
  // spazio per il testo: metà larghezza meno icona, freccia e margini
  const textW = (width - space.sm) / 2 - 2 * space.md - 36 - 2 * space.sm - 18;
  const week = t("home:week.title");
  const list = t("home:tiles.shopList");
  // stesso corpo nei due riquadri: il più grande con cui entrambi i titoli stanno in 2 righe
  const size = Math.min(tileFont(week, textW), tileFont(list, textW));
  return (
    <View style={styles.tiles}>
      <Tile
        tone="peach"
        icon={<CalendarMark />}
        title={week}
        size={size}
        a11y={t("home:tiles.weekA11y")}
        onPress={() => router.push("/settimana")}
      />
      <Tile
        tone="sage"
        icon={<CartMark />}
        title={list}
        size={size}
        a11y={`${list}: ${shopSub}`}
        onPress={() =>
          router.push(trip ? `/spesa?trip=${trip.date}` : "/spesa")
        }
      />
    </View>
  );
}

/** Corpo più grande (17 → 13) con cui il titolo di un riquadro sta in 2 righe senza spezzare parole. */
function tileFont(title: string, textW: number) {
  let size = 17;
  while (
    size > 13 &&
    (lineCount(title, Math.floor(textW / (size * 0.5))) > 2 ||
      fitFont(title, textW, 17, 13, 0.5) < size)
  )
    size -= 1;
  return size;
}

function Tile({
  tone,
  icon,
  title,
  size,
  a11y,
  onPress,
}: {
  tone: "peach" | "sage";
  icon: ReactNode;
  title: string;
  size: number;
  a11y: string;
  onPress: () => void;
}) {
  return (
    <Squish
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      outerStyle={styles.flex}
      style={[
        styles.tile,
        {
          backgroundColor:
            tone === "peach" ? colors.peachWash : colors.sageTile,
        },
      ]}
    >
      <TileWave color={tone === "peach" ? colors.peachWave : colors.sageWave} />
      <View>
        {icon}
        <Sparkle size={16} style={styles.tileSpark} />
      </View>
      <Text
        variant="heading"
        color={colors.greenDark}
        style={[
          styles.tileTitle,
          { fontSize: size, lineHeight: Math.round(size * 1.25) },
        ]}
        numberOfLines={2}
      >
        {title}
      </Text>
      <Ionicons name="chevron-forward" size={18} color={colors.greenDark} />
    </Squish>
  );
}

/** Dati non ancora caricati: la stessa forma della pagina, in grigio-verde tenue (niente salti quando arrivano). */
function HomeSkeleton() {
  return (
    <Screen contentContainerStyle={styles.content} reveal={false}>
      <Pulse style={styles.skelStack}>
        <View style={styles.header}>
          <View
            style={[styles.skel, { width: 120, height: 34, borderRadius: 10 }]}
          />
        </View>
        <View
          style={[
            styles.skel,
            { width: "100%", height: 128, borderRadius: 24 },
          ]}
        />
        <View
          style={[
            styles.skel,
            { width: "100%", height: 270, borderRadius: 24 },
          ]}
        />
        <View
          style={[styles.skel, { width: "100%", height: 56, borderRadius: 20 }]}
        />
        <View
          style={[styles.skel, { width: "100%", height: 74, borderRadius: 20 }]}
        />
      </Pulse>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // in fondo basta un margine normale: il contenuto riempie lo schermo e l'ultimo riquadro non finisce sotto la barra
  content: { paddingTop: space.xs, paddingHorizontal: PAGE_PAD, paddingBottom: space.lg },
  stack: { gap: space.md, flexGrow: 1 },
  skelStack: { gap: space.md },
  flex: { flex: 1 },
  bold: { fontWeight: "800" },
  abs: { position: "absolute" },
  row: { flexDirection: "row", gap: space.sm, alignItems: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: space.sm },
  headIcons: { flexDirection: "row", gap: space.md, marginRight: space.md },
  // banner di benvenuto
  welcome: {
    justifyContent: "center",
    paddingTop: space.lg,
    paddingBottom: space.lg + 4,
  },
  wDate: { fontSize: 15, lineHeight: 20, fontWeight: "600" },
  helloRow: { flexDirection: "row", alignItems: "flex-start" },
  hello: { letterSpacing: -0.8, fontWeight: "800", flexShrink: 1 },
  helloSpark: { marginLeft: 4, marginTop: 2 },
  subWrap: { alignSelf: "flex-start" },
  wSub: { fontSize: 16, lineHeight: 22, fontWeight: "600" },
  wLine: { position: "absolute", left: "40%", width: "40%", bottom: -9 },
  wMina: { position: "absolute" },
  wMinaSpark: { position: "absolute" },
  // card del pasto
  hero: {
    flexGrow: 1,
    alignSelf: "center",
    backgroundColor: colors.card,
    borderRadius: 24,
    overflow: "hidden",
    ...shadow.card,
  },
  heroCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    ...shadow.card,
  },
  photoBox: { overflow: "hidden" },
  photoFill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  grow: { flexGrow: 1 },
  photo: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    transform: [{ scale: 1.16 }, { translateY: 4 }],
  },
  photoActions: {
    position: "absolute",
    top: space.sm,
    right: space.sm,
    flexDirection: "row",
    gap: space.sm,
  },
  heart: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  heroBody: { gap: space.sm, paddingBottom: space.lg },
  mealChip: {
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 2,
  },
  chipText: { fontWeight: "800", fontSize: 14, lineHeight: 19 },
  heroRow: { flexDirection: "row", alignItems: "flex-end", gap: space.md },
  heroText: { flex: 1, gap: space.sm },
  heroRowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
  },
  dish: { fontWeight: "800", letterSpacing: -0.3 },
  // mai troncata: se non ci sta va a capo tra tempo e porzioni
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    rowGap: 2,
    flexShrink: 1,
  },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 14, lineHeight: 19 },
  metaSep: {
    width: 1,
    height: 17,
    backgroundColor: colors.lineStrong,
    marginHorizontal: 6,
  },
  emptyHero: { alignItems: "center", gap: space.md, padding: space.xl },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  // ingredienti
  ingrTitle: { fontWeight: "800", fontSize: 16, lineHeight: 21 },
  ingrSub: { fontSize: 14, lineHeight: 18 },
  ingr: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    minHeight: 52,
    paddingVertical: 6,
    paddingLeft: space.lg,
    paddingRight: space.md,
    borderRadius: 20,
    backgroundColor: colors.sageWash,
  },
  ingrMark: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.sageWave,
  },
  ingrMissing: { backgroundColor: colors.peachWave },
  // accessi rapidi
  tiles: { flexDirection: "row", gap: space.sm },
  tile: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    minHeight: 74,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: 20,
    overflow: "hidden",
  },
  tileTitle: { flex: 1, fontWeight: "800" },
  tileSpark: { position: "absolute", right: -9, top: -15 },
  pending: {
    gap: space.xs,
    padding: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    ...shadow.card,
  },
  pendingRow: { gap: space.sm, paddingVertical: space.xs },
  skel: { backgroundColor: colors.greenMist, borderRadius: 8 },
});
