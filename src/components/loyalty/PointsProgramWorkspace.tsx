"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, Search, Star } from "lucide-react";
import { BackOfficeShell, type BackOfficeShellContext } from "@/src/components/layout/BackOfficeShell";
import { PayDeskSwitch } from "@/src/components/ui/Switch";
import { createPointsProgram } from "@/src/features/loyalty/api";
import {
  listPriceBookProducts,
  type PriceBookProduct,
} from "@/src/features/products/api";
import {
  calculatePointsEarned,
  centsToMoneyInput,
  parseMoneyToCents,
  requiresEligibleItems,
  type PointsProgramConfiguration,
  type PointsRedemptionMode,
} from "@/src/features/loyalty/pointsProgram";

type StepId = "details" | "rules" | "items";

type ThemeClasses = {
  isDark: boolean;
  panel: string;
  nested: string;
  muted: string;
  border: string;
  input: string;
  hover: string;
  selected: string;
};

const redemptionOptions: Array<{
  mode: PointsRedemptionMode;
  label: string;
  description: string;
}> = [
  {
    mode: "PRODUCTS",
    label: "Products",
    description: "Customers use points to fully redeem eligible products.",
  },
  {
    mode: "CASHBACK",
    label: "Cashback",
    description: "Points convert into transaction-level store credit.",
  },
  {
    mode: "BOTH",
    label: "Both Products + Cashback",
    description: "Redeem eligible products first, then convert remaining points to cashback.",
  },
];

const defaultConfiguration: PointsProgramConfiguration = {
  name: "",
  pointsEarned: 10,
  spendThresholdCents: 100,
  pointValueCents: 1,
  redemptionMode: "PRODUCTS",
  cashbackStoreWide: true,
  eligibleProductIds: [],
};

function classesFor(theme: "light" | "dark"): ThemeClasses {
  const isDark = theme === "dark";

  return {
    isDark,
    panel: isDark ? "border-slate-400/15 bg-[#0f172a]" : "border-[#ded8f3] bg-white",
    nested: isDark ? "border-slate-400/15 bg-white/[0.03]" : "border-[#ded8f3] bg-[#fbfaff]",
    muted: isDark ? "text-slate-400" : "text-slate-500",
    border: isDark ? "border-slate-400/15" : "border-[#ded8f3]",
    input: isDark
      ? "border-slate-400/15 bg-white/[0.04] text-white placeholder:text-slate-500"
      : "border-[#ded8f3] bg-white text-slate-950 placeholder:text-slate-400",
    hover: isDark ? "hover:bg-white/[0.04]" : "hover:bg-[#fbfaff]",
    selected: isDark ? "border-[#7c5cff] bg-[#4f2df2]/18" : "border-[#7c5cff] bg-[#f0edff]",
  };
}

function formatCurrency(cents: number) {
  return new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(cents / 100);
}

function parsePositiveInteger(value: string) {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function getSteps(requiresItems: boolean): Array<{ id: StepId; label: string }> {
  const steps: Array<{ id: StepId; label: string }> = [
    { id: "details", label: "Program Details" },
    { id: "rules", label: "Points & Redemption" },
  ];

  if (requiresItems) {
    steps.push({ id: "items", label: "Eligible Items" });
  }

  return steps;
}

function productSearchText(product: PriceBookProduct) {
  return [
    product.productNumber,
    product.name,
    product.barcode,
    product.department.name,
    product.category?.name,
    product.priceGroup?.name,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function PointsProgramWorkspace() {
  return (
    <BackOfficeShell activeItem="loyalty">
      {(context) => <PointsProgramContent {...context} />}
    </BackOfficeShell>
  );
}

function PointsProgramContent({ capabilities, selectedStore, theme }: BackOfficeShellContext) {
  const styles = classesFor(theme);
  const [step, setStep] = useState<StepId>("details");
  const [name, setName] = useState(defaultConfiguration.name);
  const [pointsAmount, setPointsAmount] = useState(String(defaultConfiguration.pointsEarned));
  const [spendAmount, setSpendAmount] = useState(centsToMoneyInput(defaultConfiguration.spendThresholdCents));
  const [pointValue, setPointValue] = useState(centsToMoneyInput(defaultConfiguration.pointValueCents));
  const [redemptionMode, setRedemptionMode] = useState<PointsRedemptionMode>(defaultConfiguration.redemptionMode);
  const [cashbackStoreWide, setCashbackStoreWide] = useState(defaultConfiguration.cashbackStoreWide);
  const [eligibleProductIds, setEligibleProductIds] = useState<string[]>([]);
  const [selectedEligibleIds, setSelectedEligibleIds] = useState<string[]>([]);
  const [selectedAvailableIds, setSelectedAvailableIds] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [debouncedProductSearch, setDebouncedProductSearch] = useState("");
  const [products, setProducts] = useState<PriceBookProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const pointsEarned = parsePositiveInteger(pointsAmount);
  const spendThresholdCents = parseMoneyToCents(spendAmount);
  const pointValueCents = parseMoneyToCents(pointValue);
  const configuration = useMemo<PointsProgramConfiguration | null>(() => {
    if (!name.trim() || !pointsEarned || !spendThresholdCents || !pointValueCents) {
      return null;
    }

    return {
      name: name.trim(),
      pointsEarned,
      spendThresholdCents,
      pointValueCents,
      redemptionMode,
      cashbackStoreWide,
      eligibleProductIds,
    };
  }, [cashbackStoreWide, eligibleProductIds, name, pointValueCents, pointsEarned, redemptionMode, spendThresholdCents]);
  const needsEligibleItems = requiresEligibleItems({ redemptionMode, cashbackStoreWide });
  const steps = useMemo(() => getSteps(needsEligibleItems), [needsEligibleItems]);
  const stepIndex = Math.max(0, steps.findIndex((item) => item.id === step));
  const canUseLoyalty = capabilities.loyalty.available;
  const eligibleIdSet = useMemo(() => new Set(eligibleProductIds), [eligibleProductIds]);
  const eligibleProducts = useMemo(
    () => products.filter((product) => eligibleIdSet.has(product.id)),
    [eligibleIdSet, products],
  );
  const availableProducts = useMemo(() => {
    const normalizedSearch = productSearch.trim().toLowerCase();

    return products.filter((product) => {
      if (eligibleIdSet.has(product.id)) {
        return false;
      }

      return !normalizedSearch || productSearchText(product).includes(normalizedSearch);
    });
  }, [eligibleIdSet, productSearch, products]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedProductSearch(productSearch);
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [productSearch]);

  const loadProducts = useCallback(async () => {
    if (!canUseLoyalty) {
      return;
    }

    setProductsLoading(true);
    setProductsError(false);

    try {
      const response = await listPriceBookProducts(selectedStore.id, {
        search: debouncedProductSearch,
        isActive: true,
        sort: "productNumber",
        order: "asc",
        page: 1,
        limit: 100,
      });

      setProducts((current) => {
        const merged = new Map(current.map((product) => [product.id, product]));
        response.items.forEach((product) => merged.set(product.id, product));
        return Array.from(merged.values());
      });
    } catch {
      setProductsError(true);
    } finally {
      setProductsLoading(false);
    }
  }, [canUseLoyalty, debouncedProductSearch, selectedStore.id]);

  useEffect(() => {
    queueMicrotask(() => void loadProducts());
  }, [loadProducts]);

  useEffect(() => {
    if (!needsEligibleItems && step === "items") {
      queueMicrotask(() => {
        setStep("rules");
      });
    }
  }, [needsEligibleItems, step]);

  function stepIsValid(currentStep: StepId) {
    if (currentStep === "details") {
      return Boolean(name.trim());
    }

    if (currentStep === "rules") {
      return Boolean(pointsEarned && spendThresholdCents && pointValueCents && redemptionMode);
    }

    return !(redemptionMode === "CASHBACK" && !cashbackStoreWide) || eligibleProductIds.length > 0;
  }

  function continueFlow() {
    if (!stepIsValid(step)) {
      return;
    }

    setSaveError("");
    setSaveMessage("");
    const nextStep = steps[stepIndex + 1];

    if (nextStep) {
      setIsReviewing(false);
      setStep(nextStep.id);
      return;
    }

    setIsReviewing(true);
  }

  function goBack() {
    const previousStep = steps[stepIndex - 1];

    if (previousStep) {
      setIsReviewing(false);
      setStep(previousStep.id);
    }
  }

  function moveAvailableToEligible() {
    setEligibleProductIds((current) => Array.from(new Set([...current, ...selectedAvailableIds])));
    setSelectedAvailableIds([]);
  }

  function moveEligibleToAvailable() {
    const selected = new Set(selectedEligibleIds);
    setEligibleProductIds((current) => current.filter((id) => !selected.has(id)));
    setSelectedEligibleIds([]);
  }

  async function saveProgram() {
    if (!configuration || (needsEligibleItems && !configuration.eligibleProductIds.length)) {
      setSaveError("Select at least one eligible product before saving this program.");
      return;
    }

    setIsSaving(true);
    setSaveError("");
    setSaveMessage("");

    try {
      await createPointsProgram(selectedStore.id, {
        ...configuration,
        isActive: true,
      });
      setSaveMessage("Points program saved.");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save the points program.");
    } finally {
      setIsSaving(false);
    }
  }

  if (!canUseLoyalty) {
    return (
      <section className={`rounded-[8px] border p-6 ${styles.panel}`}>
        <h1 className="text-2xl font-bold tracking-normal">Points Program</h1>
        <p className={`mt-2 max-w-[720px] text-sm font-semibold leading-6 ${styles.muted}`}>
          Customers will earn points from purchases and redeem those points for rewards.
        </p>
        <div className={`mt-8 rounded-[8px] border p-5 ${styles.nested}`}>
          <h2 className="text-base font-bold tracking-normal">Feature unavailable</h2>
          <p className={`mt-2 text-sm font-semibold leading-6 ${styles.muted}`}>
            Loyalty is a paid service and is not active for the selected store.
          </p>
          <a
            href="/settings/store/services"
            className="mt-4 inline-flex h-10 items-center rounded-[7px] bg-[#4f2df2] px-4 text-sm font-bold text-white transition hover:bg-[#4322dd] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7c5cff]/35"
          >
            Manage services
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className={`rounded-[8px] border p-6 ${styles.panel}`}>
        <h1 className="text-2xl font-bold tracking-normal">Points Program</h1>
        <p className={`mt-2 max-w-[760px] text-sm font-semibold leading-6 ${styles.muted}`}>
          Configure how customers earn points, how those points convert into value, and which products can be redeemed.
        </p>
      </div>

      <section className={`rounded-[8px] border p-5 ${styles.panel}`} aria-label="Points program setup">
        <Stepper steps={steps} currentIndex={stepIndex} styles={styles} />

        <div className="mt-7">
          {step === "details" ? (
            <ProgramDetailsStep name={name} onNameChange={setName} styles={styles} />
          ) : null}

          {step === "rules" ? (
            <RulesStep
              pointsAmount={pointsAmount}
              spendAmount={spendAmount}
              pointValue={pointValue}
              pointsEarned={pointsEarned}
              spendThresholdCents={spendThresholdCents}
              pointValueCents={pointValueCents}
              redemptionMode={redemptionMode}
              cashbackStoreWide={cashbackStoreWide}
              configuration={configuration}
              styles={styles}
              onPointsAmountChange={setPointsAmount}
              onSpendAmountChange={setSpendAmount}
              onPointValueChange={setPointValue}
              onRedemptionModeChange={setRedemptionMode}
              onCashbackStoreWideChange={setCashbackStoreWide}
            />
          ) : null}

          {step === "items" ? (
            <EligibleItemsStep
              eligibleProducts={eligibleProducts}
              availableProducts={availableProducts}
              productSearch={productSearch}
              selectedEligibleIds={selectedEligibleIds}
              selectedAvailableIds={selectedAvailableIds}
              productsLoading={productsLoading}
              productsError={productsError}
              styles={styles}
              onProductSearchChange={setProductSearch}
              onSelectedEligibleIdsChange={setSelectedEligibleIds}
              onSelectedAvailableIdsChange={setSelectedAvailableIds}
              onMoveAvailableToEligible={moveAvailableToEligible}
              onMoveEligibleToAvailable={moveEligibleToAvailable}
              onRetry={() => void loadProducts()}
            />
          ) : null}
        </div>

        {isReviewing && configuration ? (
          <div className={`mt-7 rounded-[8px] border p-5 ${styles.nested}`}>
            <h2 className="text-base font-extrabold tracking-normal">Configuration ready for backend persistence</h2>
            <dl className="mt-4 grid gap-3 text-sm font-semibold sm:grid-cols-2">
              <SummaryField label="Program Name" value={configuration.name} mutedClass={styles.muted} />
              <SummaryField label="Redemption Type" value={redemptionOptions.find((option) => option.mode === configuration.redemptionMode)?.label ?? configuration.redemptionMode} mutedClass={styles.muted} />
              <SummaryField label="Earning Rule" value={`${configuration.pointsEarned} points per ${formatCurrency(configuration.spendThresholdCents)} spent`} mutedClass={styles.muted} />
              <SummaryField label="Point Value" value={`1 point = ${formatCurrency(configuration.pointValueCents)}`} mutedClass={styles.muted} />
              <SummaryField label="Cashback Scope" value={configuration.redemptionMode === "CASHBACK" && configuration.cashbackStoreWide ? "Store wide" : "Selected eligible products"} mutedClass={styles.muted} />
              <SummaryField label="Eligible Products" value={requiresEligibleItems(configuration) ? String(configuration.eligibleProductIds.length) : "Not required for store-wide cashback"} mutedClass={styles.muted} />
            </dl>
            <p className={`mt-4 text-sm font-semibold leading-6 ${styles.muted}`}>
              Review the configuration, then save it for this store.
            </p>
            {saveMessage ? <p className="mt-4 text-sm font-bold text-emerald-500">{saveMessage}</p> : null}
            {saveError ? <p className="mt-4 text-sm font-bold text-red-500">{saveError}</p> : null}
          </div>
        ) : null}

        <div className={`mt-8 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between ${styles.border}`}>
          <button
            type="button"
            onClick={goBack}
            disabled={stepIndex === 0}
            className={`inline-flex h-11 items-center justify-center gap-2 rounded-[8px] border px-5 text-sm font-extrabold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles.input}`}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back
          </button>
          <button
            type="button"
            onClick={isReviewing ? saveProgram : continueFlow}
            disabled={isSaving || !stepIsValid(step)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[7px] bg-[#4f2df2] px-5 text-sm font-extrabold text-white transition hover:bg-[#4322dd] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7c5cff]/35 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {isReviewing ? "Save Program" : stepIndex === steps.length - 1 ? "Review" : "Continue"}
            {!isReviewing ? <ArrowRight className="size-4" aria-hidden="true" /> : null}
          </button>
        </div>
      </section>
    </section>
  );
}

function SummaryField({ label, value, mutedClass }: { label: string; value: string; mutedClass: string }) {
  return (
    <div>
      <dt className={`text-xs font-extrabold uppercase tracking-[0.08em] ${mutedClass}`}>{label}</dt>
      <dd className="mt-1 font-extrabold">{value}</dd>
    </div>
  );
}

function Stepper({
  steps,
  currentIndex,
  styles,
}: {
  steps: Array<{ id: StepId; label: string }>;
  currentIndex: number;
  styles: ThemeClasses;
}) {
  return (
    <div>
      <div className={`h-2 overflow-hidden rounded-full ${styles.isDark ? "bg-white/[0.06]" : "bg-[#f0edff]"}`}>
        <div
          className="h-full rounded-full bg-[#4f2df2] transition-all"
          style={{ width: `${((currentIndex + 1) / steps.length) * 100}%` }}
        />
      </div>
      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {steps.map((item, index) => {
          const state = index < currentIndex ? "complete" : index === currentIndex ? "current" : "upcoming";
          const active = state !== "upcoming";

          return (
            <li
              key={item.id}
              className={`flex items-center gap-3 rounded-[8px] border p-3 ${active ? styles.selected : styles.nested}`}
            >
              <span className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-extrabold ${active ? "bg-[#4f2df2] text-white" : "bg-slate-500/15 text-slate-500"}`}>
                {state === "complete" ? <Check className="size-4" aria-hidden="true" /> : index + 1}
              </span>
              <span>
                <span className={`block text-[10px] font-extrabold uppercase tracking-[0.08em] ${styles.muted}`}>
                  Step {index + 1}
                </span>
                <span className="block text-sm font-extrabold">{item.label}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ProgramDetailsStep({
  name,
  styles,
  onNameChange,
}: {
  name: string;
  styles: ThemeClasses;
  onNameChange: (value: string) => void;
}) {
  const showError = !name.trim();

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="text-xl font-extrabold tracking-normal">Program Details</h2>
        <p className={`mt-2 text-sm font-semibold leading-6 ${styles.muted}`}>
          Name the points program customers will see at this store.
        </p>
      </div>
      <label className="max-w-xl text-sm font-bold">
        Program Name
        <input
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          placeholder="Sa Vapes Rewards"
          className={`mt-2 h-11 w-full rounded-[8px] border px-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`}
        />
      </label>
      {showError ? (
        <p className="text-sm font-bold text-red-500">Program name is required.</p>
      ) : null}
    </div>
  );
}

function RulesStep({
  pointsAmount,
  spendAmount,
  pointValue,
  pointsEarned,
  spendThresholdCents,
  pointValueCents,
  redemptionMode,
  cashbackStoreWide,
  configuration,
  styles,
  onPointsAmountChange,
  onSpendAmountChange,
  onPointValueChange,
  onRedemptionModeChange,
  onCashbackStoreWideChange,
}: {
  pointsAmount: string;
  spendAmount: string;
  pointValue: string;
  pointsEarned: number | null;
  spendThresholdCents: number | null;
  pointValueCents: number | null;
  redemptionMode: PointsRedemptionMode;
  cashbackStoreWide: boolean;
  configuration: PointsProgramConfiguration | null;
  styles: ThemeClasses;
  onPointsAmountChange: (value: string) => void;
  onSpendAmountChange: (value: string) => void;
  onPointValueChange: (value: string) => void;
  onRedemptionModeChange: (value: PointsRedemptionMode) => void;
  onCashbackStoreWideChange: (value: boolean) => void;
}) {
  const examplePoints = configuration ? calculatePointsEarned(2500, configuration) : 0;
  const exampleDiscount = pointValueCents && pointsEarned ? pointsEarned * pointValueCents : 0;

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-normal">Points & Redemption</h2>
        <p className={`mt-2 text-sm font-semibold leading-6 ${styles.muted}`}>
          Define how customers earn points and how those points are redeemed.
        </p>
      </div>

      <section className={`rounded-[8px] border p-5 ${styles.nested}`}>
        <h3 className="text-base font-extrabold">Point Earning</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr]">
          <label className="text-sm font-bold">
            Customer earns
            <input
              type="number"
              min="1"
              step="1"
              value={pointsAmount}
              onChange={(event) => onPointsAmountChange(event.target.value)}
              className={`mt-2 h-11 w-full rounded-[8px] border px-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`}
            />
          </label>
          <label className="text-sm font-bold">
            For every dollar amount spent
            <input
              inputMode="decimal"
              value={spendAmount}
              onChange={(event) => onSpendAmountChange(event.target.value)}
              className={`mt-2 h-11 w-full rounded-[8px] border px-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`}
            />
          </label>
        </div>
        {!pointsEarned || !spendThresholdCents ? (
          <p className="mt-3 text-sm font-bold text-red-500">Enter positive point and spend values.</p>
        ) : (
          <p className={`mt-3 text-sm font-semibold ${styles.muted}`}>
            Example: {examplePoints.toLocaleString()} points earned on {formatCurrency(2500)} eligible spend.
          </p>
        )}
        <p className={`mt-4 rounded-[8px] border p-4 text-sm font-semibold leading-6 ${styles.panel} ${styles.muted}`}>
          All products in the store contribute toward earning points. Redemption eligibility only controls where those points can be used.
        </p>
      </section>

      <section className={`rounded-[8px] border p-5 ${styles.nested}`}>
        <h3 className="text-base font-extrabold">Point Value</h3>
        <label className="mt-4 block max-w-sm text-sm font-bold">
          1 point equals
          <input
            inputMode="decimal"
            value={pointValue}
            onChange={(event) => onPointValueChange(event.target.value)}
            className={`mt-2 h-11 w-full rounded-[8px] border px-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`}
          />
        </label>
        {!pointValueCents ? (
          <p className="mt-3 text-sm font-bold text-red-500">Enter a positive dollar value with up to two decimals.</p>
        ) : (
          <p className={`mt-3 text-sm font-semibold ${styles.muted}`}>
            Example: {pointsEarned ?? 0} points are worth {formatCurrency(exampleDiscount)}.
          </p>
        )}
      </section>

      <section className={`rounded-[8px] border p-5 ${styles.nested}`}>
        <h3 className="text-base font-extrabold">Redemption Type</h3>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {redemptionOptions.map((option) => {
            const isSelected = option.mode === redemptionMode;

            return (
              <button
                key={option.mode}
                type="button"
                onClick={() => onRedemptionModeChange(option.mode)}
                className={`rounded-[8px] border p-4 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7c5cff]/25 ${isSelected ? styles.selected : styles.panel}`}
                aria-pressed={isSelected}
              >
                <span className="flex items-center gap-2 text-sm font-extrabold">
                  <Star className="size-4 text-[#4f2df2]" aria-hidden="true" />
                  {option.label}
                </span>
                <span className={`mt-2 block text-xs font-semibold leading-5 ${styles.muted}`}>
                  {option.description}
                </span>
              </button>
            );
          })}
        </div>

        {redemptionMode === "CASHBACK" ? (
          <div className={`mt-5 rounded-[8px] border p-4 ${styles.panel}`}>
            <PayDeskSwitch
              label="Store Wide"
              helper={
                cashbackStoreWide
                  ? "All products in the store are eligible for cashback redemption. Turn this off to restrict cashback redemption to selected products."
                  : "Cashback can only be redeemed against products selected in Eligible Items."
              }
              checked={cashbackStoreWide}
              onChange={onCashbackStoreWideChange}
              className="flex-row-reverse items-center justify-between"
            />
          </div>
        ) : null}
      </section>
    </div>
  );
}

function EligibleItemsStep({
  eligibleProducts,
  availableProducts,
  productSearch,
  selectedEligibleIds,
  selectedAvailableIds,
  productsLoading,
  productsError,
  styles,
  onProductSearchChange,
  onSelectedEligibleIdsChange,
  onSelectedAvailableIdsChange,
  onMoveAvailableToEligible,
  onMoveEligibleToAvailable,
  onRetry,
}: {
  eligibleProducts: PriceBookProduct[];
  availableProducts: PriceBookProduct[];
  productSearch: string;
  selectedEligibleIds: string[];
  selectedAvailableIds: string[];
  productsLoading: boolean;
  productsError: boolean;
  styles: ThemeClasses;
  onProductSearchChange: (value: string) => void;
  onSelectedEligibleIdsChange: (value: string[]) => void;
  onSelectedAvailableIdsChange: (value: string[]) => void;
  onMoveAvailableToEligible: () => void;
  onMoveEligibleToAvailable: () => void;
  onRetry: () => void;
}) {
  return (
    <div className="grid gap-5">
      <div>
        <h2 className="text-xl font-extrabold tracking-normal">Eligible Items</h2>
        <p className={`mt-2 text-sm font-semibold leading-6 ${styles.muted}`}>
          Choose which products can be fully redeemed with points. Product redemptions use the cheapest eligible item first.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div aria-hidden="true" className="hidden xl:block" />
        <div aria-hidden="true" className="hidden xl:block" />
        <label className="text-sm font-bold">
          Search Available Products
          <span className="relative mt-2 block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              value={productSearch}
              onChange={(event) => onProductSearchChange(event.target.value)}
              className={`h-11 w-full rounded-[8px] border py-2 pl-10 pr-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`}
              placeholder="Product #, barcode, name, department"
            />
          </span>
        </label>

        <ProductTransferTable
          title="Eligible Items"
          products={eligibleProducts}
          selectedIds={selectedEligibleIds}
          styles={styles}
          empty="No eligible items selected."
          onSelectedIdsChange={onSelectedEligibleIdsChange}
        />

        <div className="flex items-center justify-center gap-3 xl:flex-col">
          <button
            type="button"
            onClick={onMoveAvailableToEligible}
            disabled={!selectedAvailableIds.length}
            className={`grid size-11 place-items-center rounded-[8px] border text-sm font-extrabold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles.input}`}
            aria-label="Move selected available products into eligible items"
            title="Move selected available products into eligible items"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onMoveEligibleToAvailable}
            disabled={!selectedEligibleIds.length}
            className={`grid size-11 place-items-center rounded-[8px] border text-sm font-extrabold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles.input}`}
            aria-label="Move selected eligible items back to available products"
            title="Move selected eligible items back to available products"
          >
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </div>

        <ProductTransferTable
          title="Available Products"
          products={availableProducts}
          selectedIds={selectedAvailableIds}
          styles={styles}
          empty={productsLoading ? "Loading products..." : "No available products match this search."}
          onSelectedIdsChange={onSelectedAvailableIdsChange}
        />
      </div>

      {productsError ? (
        <div className={`rounded-[8px] border p-4 ${styles.nested}`}>
          <p className="text-sm font-bold text-red-500">Unable to load products.</p>
          <button type="button" onClick={onRetry} className="mt-3 h-10 rounded-[7px] bg-[#4f2df2] px-4 text-sm font-bold text-white">
            {productsLoading ? <Loader2 className="mr-2 inline size-4 animate-spin" aria-hidden="true" /> : null}
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ProductTransferTable({
  title,
  products,
  selectedIds,
  styles,
  empty,
  onSelectedIdsChange,
}: {
  title: string;
  products: PriceBookProduct[];
  selectedIds: string[];
  styles: ThemeClasses;
  empty: string;
  onSelectedIdsChange: (value: string[]) => void;
}) {
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  function toggleProduct(productId: string) {
    onSelectedIdsChange(
      selectedSet.has(productId)
        ? selectedIds.filter((id) => id !== productId)
        : [...selectedIds, productId],
    );
  }

  return (
    <section className={`flex h-[460px] flex-col overflow-hidden rounded-[8px] border ${styles.panel}`}>
      <div className={`border-b px-4 py-3 ${styles.border}`}>
        <h3 className="text-sm font-extrabold">{title}</h3>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[460px] border-collapse text-left text-sm">
          <thead className={`sticky top-0 z-10 ${styles.panel}`}>
            <tr className={`border-b text-xs font-extrabold uppercase ${styles.border} ${styles.muted}`}>
              <th className="w-20 px-4 py-3">Select</th>
              <th className="px-4 py-3">Item #</th>
              <th className="px-4 py-3">Product Name</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className={`border-b ${styles.border} ${styles.hover}`}>
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedSet.has(product.id)}
                    onChange={() => toggleProduct(product.id)}
                    className="size-4 accent-[#4f2df2]"
                    aria-label={`Select ${product.name}`}
                  />
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{product.productNumber}</td>
                <td className="px-4 py-3 font-semibold">{product.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!products.length ? (
          <div className="p-5">
            <p className={`text-sm font-semibold ${styles.muted}`}>{empty}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
