"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Gift, Loader2, Percent, Search } from "lucide-react";
import { BackOfficeShell, type BackOfficeShellContext } from "@/src/components/layout/BackOfficeShell";
import { createPunchCardProgram } from "@/src/features/loyalty/api";
import {
  centsToMoneyInput,
  parseDiscountPercentage,
  parseMoneyToCentsAllowZero,
  parsePositiveInteger,
  type PunchCardProgramConfiguration,
  type PunchCardRewardType,
} from "@/src/features/loyalty/punchCardProgram";
import {
  getStoreDepartments,
  listPriceBookProducts,
  type Department,
  type PriceBookProduct,
} from "@/src/features/products/api";

type StepId = "details" | "reward" | "rules";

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

const steps: Array<{ id: StepId; label: string }> = [
  { id: "details", label: "Program Details" },
  { id: "reward", label: "Punch Card Reward" },
  { id: "rules", label: "Qualification Rules" },
];

const rewardOptions: Array<{
  type: PunchCardRewardType;
  label: string;
  description: string;
}> = [
  {
    type: "PERCENTAGE_DISCOUNT",
    label: "Percentage Discount",
    description: "Apply a percentage discount when a completed punch card reward is redeemed.",
  },
  {
    type: "FREE_PRODUCT",
    label: "Free Product",
    description: "Give the customer one selected store product for free.",
  },
];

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

function productSearchText(product: PriceBookProduct) {
  return [product.productNumber, product.name, product.barcode, product.department.name]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function PunchCardProgramWorkspace() {
  return (
    <BackOfficeShell activeItem="loyalty">
      {(context) => <PunchCardProgramContent {...context} />}
    </BackOfficeShell>
  );
}

function PunchCardProgramContent({ capabilities, selectedStore, theme }: BackOfficeShellContext) {
  const styles = classesFor(theme);
  const [step, setStep] = useState<StepId>("details");
  const [name, setName] = useState("");
  const [rewardType, setRewardType] = useState<PunchCardRewardType>("PERCENTAGE_DISCOUNT");
  const [discountPercentageInput, setDiscountPercentageInput] = useState("10");
  const [freeProductSearch, setFreeProductSearch] = useState("");
  const [debouncedFreeProductSearch, setDebouncedFreeProductSearch] = useState("");
  const [productResults, setProductResults] = useState<PriceBookProduct[]>([]);
  const [selectedFreeProduct, setSelectedFreeProduct] = useState<PriceBookProduct | null>(null);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState(false);
  const [requiredTransactionsInput, setRequiredTransactionsInput] = useState("10");
  const [minimumAmountInput, setMinimumAmountInput] = useState(centsToMoneyInput(500));
  const [storeWide, setStoreWide] = useState(true);
  const [eligibleDepartmentIds, setEligibleDepartmentIds] = useState<string[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(false);
  const [departmentsError, setDepartmentsError] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const canUseLoyalty = capabilities.loyalty.available;
  const discountPercentage = parseDiscountPercentage(discountPercentageInput);
  const requiredTransactions = parsePositiveInteger(requiredTransactionsInput);
  const minimumTransactionCents = parseMoneyToCentsAllowZero(minimumAmountInput);
  const selectedDepartmentSet = useMemo(() => new Set(eligibleDepartmentIds), [eligibleDepartmentIds]);
  const selectedDepartments = useMemo(
    () => departments.filter((department) => selectedDepartmentSet.has(department.id)),
    [departments, selectedDepartmentSet],
  );
  const allDepartmentsSelected = departments.length > 0 && eligibleDepartmentIds.length === departments.length;
  const filteredProductResults = useMemo(() => {
    const search = freeProductSearch.trim().toLowerCase();
    return productResults.filter((product) => !search || productSearchText(product).includes(search));
  }, [freeProductSearch, productResults]);

  const configuration = useMemo<PunchCardProgramConfiguration | null>(() => {
    if (!name.trim() || !requiredTransactions || minimumTransactionCents === null) {
      return null;
    }

    if (rewardType === "PERCENTAGE_DISCOUNT" && !discountPercentage) {
      return null;
    }

    if (rewardType === "FREE_PRODUCT" && !selectedFreeProduct) {
      return null;
    }

    if (!storeWide && eligibleDepartmentIds.length === 0) {
      return null;
    }

    return {
      name: name.trim(),
      rewardType,
      discountPercentage: rewardType === "PERCENTAGE_DISCOUNT" ? discountPercentage : null,
      freeProductId: rewardType === "FREE_PRODUCT" ? selectedFreeProduct?.id ?? null : null,
      requiredTransactions,
      minimumTransactionCents,
      storeWide,
      eligibleDepartmentIds: storeWide ? [] : eligibleDepartmentIds,
    };
  }, [
    discountPercentage,
    eligibleDepartmentIds,
    minimumTransactionCents,
    name,
    requiredTransactions,
    rewardType,
    selectedFreeProduct,
    storeWide,
  ]);

  const stepIndex = Math.max(0, steps.findIndex((item) => item.id === step));

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedFreeProductSearch(freeProductSearch);
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [freeProductSearch]);

  const loadProducts = useCallback(async () => {
    if (!canUseLoyalty || rewardType !== "FREE_PRODUCT") return;

    setProductsLoading(true);
    setProductsError(false);

    try {
      const response = await listPriceBookProducts(selectedStore.id, {
        search: debouncedFreeProductSearch,
        isActive: true,
        sort: "productNumber",
        order: "asc",
        page: 1,
        limit: 25,
      });

      setProductResults(response.items);
    } catch {
      setProductsError(true);
    } finally {
      setProductsLoading(false);
    }
  }, [canUseLoyalty, debouncedFreeProductSearch, rewardType, selectedStore.id]);

  const loadDepartments = useCallback(async () => {
    if (!canUseLoyalty) return;

    setDepartmentsLoading(true);
    setDepartmentsError(false);

    try {
      setDepartments(await getStoreDepartments(selectedStore.id, { active: true, limit: 250 }));
    } catch {
      setDepartmentsError(true);
    } finally {
      setDepartmentsLoading(false);
    }
  }, [canUseLoyalty, selectedStore.id]);

  useEffect(() => {
    queueMicrotask(() => void loadProducts());
  }, [loadProducts]);

  useEffect(() => {
    queueMicrotask(() => void loadDepartments());
  }, [loadDepartments]);

  useEffect(() => {
    if (storeWide) {
      queueMicrotask(() => {
        setEligibleDepartmentIds(departments.map((department) => department.id));
      });
    }
  }, [departments, storeWide]);

  function stepIsValid(currentStep: StepId) {
    if (currentStep === "details") return Boolean(name.trim());
    if (currentStep === "reward") {
      return rewardType === "PERCENTAGE_DISCOUNT" ? Boolean(discountPercentage) : Boolean(selectedFreeProduct);
    }

    return Boolean(
      requiredTransactions &&
        minimumTransactionCents !== null &&
        (storeWide || eligibleDepartmentIds.length > 0),
    );
  }

  function continueFlow() {
    if (!stepIsValid(step)) return;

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

  function toggleStoreWide(checked: boolean) {
    setStoreWide(checked);
    setEligibleDepartmentIds(checked ? departments.map((department) => department.id) : []);
  }

  function toggleDepartment(departmentId: string) {
    setEligibleDepartmentIds((current) => {
      const selected = new Set(current);
      if (selected.has(departmentId)) {
        selected.delete(departmentId);
      } else {
        selected.add(departmentId);
      }

      const next = [...selected];
      setStoreWide(departments.length > 0 && next.length === departments.length);
      return next;
    });
  }

  async function saveProgram() {
    if (!configuration) {
      setSaveError("Complete the punch card configuration before saving.");
      return;
    }

    setIsSaving(true);
    setSaveError("");
    setSaveMessage("");

    try {
      await createPunchCardProgram(selectedStore.id, { ...configuration, isActive: true });
      setSaveMessage("Punch card program saved.");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save the punch card program.");
    } finally {
      setIsSaving(false);
    }
  }

  if (!canUseLoyalty) {
    return (
      <section className={`rounded-[8px] border p-6 ${styles.panel}`}>
        <h1 className="text-2xl font-bold tracking-normal">Punch Card Program</h1>
        <p className={`mt-2 max-w-[720px] text-sm font-semibold leading-6 ${styles.muted}`}>
          Customers will earn a reward after completing a configured number of qualifying transactions.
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
        <h1 className="text-2xl font-bold tracking-normal">Punch Card Program</h1>
        <p className={`mt-2 max-w-[760px] text-sm font-semibold leading-6 ${styles.muted}`}>
          Configure the reward customers earn after completing a set number of qualifying transactions.
        </p>
      </div>

      <section className={`rounded-[8px] border p-5 ${styles.panel}`} aria-label="Punch card program setup">
        <Stepper currentIndex={stepIndex} styles={styles} />

        <div className="mt-7">
          {step === "details" ? (
            <ProgramDetailsStep name={name} styles={styles} onNameChange={setName} />
          ) : null}

          {step === "reward" ? (
            <RewardStep
              discountPercentage={discountPercentage}
              discountPercentageInput={discountPercentageInput}
              filteredProductResults={filteredProductResults}
              freeProductSearch={freeProductSearch}
              productsError={productsError}
              productsLoading={productsLoading}
              rewardType={rewardType}
              selectedFreeProduct={selectedFreeProduct}
              styles={styles}
              onDiscountPercentageChange={setDiscountPercentageInput}
              onFreeProductSearchChange={setFreeProductSearch}
              onRewardTypeChange={setRewardType}
              onSelectFreeProduct={setSelectedFreeProduct}
              onRetry={() => void loadProducts()}
            />
          ) : null}

          {step === "rules" ? (
            <QualificationRulesStep
              allDepartmentsSelected={allDepartmentsSelected}
              departments={departments}
              departmentsError={departmentsError}
              departmentsLoading={departmentsLoading}
              eligibleDepartmentIds={eligibleDepartmentIds}
              minimumAmountInput={minimumAmountInput}
              minimumTransactionCents={minimumTransactionCents}
              requiredTransactions={requiredTransactions}
              requiredTransactionsInput={requiredTransactionsInput}
              storeWide={storeWide}
              styles={styles}
              onMinimumAmountChange={setMinimumAmountInput}
              onRequiredTransactionsChange={setRequiredTransactionsInput}
              onRetryDepartments={() => void loadDepartments()}
              onStoreWideChange={toggleStoreWide}
              onToggleDepartment={toggleDepartment}
            />
          ) : null}
        </div>

        {isReviewing && configuration ? (
          <ReviewState
            configuration={configuration}
            selectedDepartments={selectedDepartments}
            selectedFreeProduct={selectedFreeProduct}
            styles={styles}
            saveError={saveError}
            saveMessage={saveMessage}
          />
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

function Stepper({ currentIndex, styles }: { currentIndex: number; styles: ThemeClasses }) {
  return (
    <div>
      <div className={`h-2 overflow-hidden rounded-full ${styles.isDark ? "bg-white/[0.06]" : "bg-[#f0edff]"}`}>
        <div className="h-full rounded-full bg-[#4f2df2] transition-all" style={{ width: `${((currentIndex + 1) / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-4 grid gap-3 md:grid-cols-3">
        {steps.map((item, index) => {
          const state = index < currentIndex ? "complete" : index === currentIndex ? "current" : "upcoming";
          const active = state !== "upcoming";

          return (
            <li key={item.id} className={`flex items-center gap-3 rounded-[8px] border p-3 ${active ? styles.selected : styles.nested}`}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-extrabold ${active ? "bg-[#4f2df2] text-white" : "bg-slate-500/15 text-slate-500"}`}>
                {state === "complete" ? <Check className="size-4" aria-hidden="true" /> : index + 1}
              </span>
              <span>
                <span className={`block text-[10px] font-extrabold uppercase tracking-[0.08em] ${styles.muted}`}>Step {index + 1}</span>
                <span className="block text-sm font-extrabold">{item.label}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ProgramDetailsStep({ name, styles, onNameChange }: { name: string; styles: ThemeClasses; onNameChange: (value: string) => void }) {
  return (
    <div className="grid gap-5">
      <div>
        <h2 className="text-xl font-extrabold tracking-normal">Program Details</h2>
        <p className={`mt-2 text-sm font-semibold leading-6 ${styles.muted}`}>Name the punch card program customers will see at this store.</p>
      </div>
      <label className="max-w-xl text-sm font-bold">
        Program Name
        <input value={name} onChange={(event) => onNameChange(event.target.value)} placeholder="Coffee Punch Card" className={`mt-2 h-11 w-full rounded-[8px] border px-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`} />
      </label>
      {!name.trim() ? <p className="text-sm font-bold text-red-500">Program name is required.</p> : null}
    </div>
  );
}

function RewardStep({
  discountPercentage,
  discountPercentageInput,
  filteredProductResults,
  freeProductSearch,
  productsError,
  productsLoading,
  rewardType,
  selectedFreeProduct,
  styles,
  onDiscountPercentageChange,
  onFreeProductSearchChange,
  onRewardTypeChange,
  onSelectFreeProduct,
  onRetry,
}: {
  discountPercentage: number | null;
  discountPercentageInput: string;
  filteredProductResults: PriceBookProduct[];
  freeProductSearch: string;
  productsError: boolean;
  productsLoading: boolean;
  rewardType: PunchCardRewardType;
  selectedFreeProduct: PriceBookProduct | null;
  styles: ThemeClasses;
  onDiscountPercentageChange: (value: string) => void;
  onFreeProductSearchChange: (value: string) => void;
  onRewardTypeChange: (value: PunchCardRewardType) => void;
  onSelectFreeProduct: (product: PriceBookProduct | null) => void;
  onRetry: () => void;
}) {
  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-normal">Punch Card Reward</h2>
        <p className={`mt-2 text-sm font-semibold leading-6 ${styles.muted}`}>Choose what the customer receives after completing the required number of qualifying transactions.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {rewardOptions.map((option) => {
          const selected = option.type === rewardType;
          const Icon = option.type === "PERCENTAGE_DISCOUNT" ? Percent : Gift;

          return (
            <button key={option.type} type="button" onClick={() => onRewardTypeChange(option.type)} className={`rounded-[8px] border p-4 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7c5cff]/25 ${selected ? styles.selected : styles.panel}`} aria-pressed={selected}>
              <span className="flex items-center gap-2 text-sm font-extrabold"><Icon className="size-4 text-[#4f2df2]" aria-hidden="true" />{option.label}</span>
              <span className={`mt-2 block text-xs font-semibold leading-5 ${styles.muted}`}>{option.description}</span>
            </button>
          );
        })}
      </div>

      {rewardType === "PERCENTAGE_DISCOUNT" ? (
        <section className={`rounded-[8px] border p-5 ${styles.nested}`}>
          <h3 className="text-base font-extrabold">Percentage Discount</h3>
          <label className="mt-4 block max-w-sm text-sm font-bold">
            Discount Percentage
            <span className="mt-2 flex items-center gap-2">
              <input value={discountPercentageInput} onChange={(event) => onDiscountPercentageChange(event.target.value)} inputMode="decimal" className={`h-11 w-full rounded-[8px] border px-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`} />
              <span className="text-sm font-extrabold">%</span>
            </span>
          </label>
          {!discountPercentage ? <p className="mt-3 text-sm font-bold text-red-500">Enter a discount greater than 0 and no more than 100.</p> : null}
        </section>
      ) : (
        <section className={`rounded-[8px] border p-5 ${styles.nested}`}>
          <h3 className="text-base font-extrabold">Free Product</h3>
          <label className="mt-4 block text-sm font-bold">
            Search by barcode or product #
            <span className="relative mt-2 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input value={freeProductSearch} onChange={(event) => onFreeProductSearchChange(event.target.value)} className={`h-11 w-full rounded-[8px] border py-2 pl-10 pr-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`} placeholder="Barcode, product #, or name" />
            </span>
          </label>

          <div className={`mt-4 rounded-[8px] border p-4 ${styles.panel}`}>
            <h4 className="text-sm font-extrabold">Selected Product</h4>
            {selectedFreeProduct ? (
              <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm font-semibold leading-6">
                  <p>Item #: {selectedFreeProduct.productNumber}</p>
                  <p>Product: {selectedFreeProduct.name}</p>
                  <p>Barcode: {selectedFreeProduct.barcode}</p>
                </div>
                <button type="button" onClick={() => onSelectFreeProduct(null)} className={`h-10 rounded-[7px] border px-4 text-sm font-bold ${styles.input}`}>Change Product</button>
              </div>
            ) : (
              <p className={`mt-2 text-sm font-semibold ${styles.muted}`}>No free product selected.</p>
            )}
          </div>

          <div className={`mt-4 max-h-[280px] overflow-auto rounded-[8px] border ${styles.panel}`}>
            {productsLoading ? <p className="p-4 text-sm font-bold"><Loader2 className="mr-2 inline size-4 animate-spin" aria-hidden="true" />Loading products...</p> : null}
            {productsError ? (
              <div className="p-4">
                <p className="text-sm font-bold text-red-500">Unable to load products.</p>
                <button type="button" onClick={onRetry} className="mt-3 h-10 rounded-[7px] bg-[#4f2df2] px-4 text-sm font-bold text-white">Retry</button>
              </div>
            ) : null}
            {!productsLoading && !productsError && filteredProductResults.length === 0 ? <p className={`p-4 text-sm font-semibold ${styles.muted}`}>No products match this search.</p> : null}
            {!productsError && filteredProductResults.map((product) => (
              <button key={product.id} type="button" onClick={() => onSelectFreeProduct(product)} className={`flex w-full items-center justify-between gap-4 border-b px-4 py-3 text-left text-sm transition last:border-b-0 ${styles.border} ${styles.hover}`}>
                <span>
                  <span className="block font-extrabold">{product.name}</span>
                  <span className={`block font-semibold ${styles.muted}`}>Item #{product.productNumber} • {product.barcode}</span>
                </span>
                <span className="shrink-0 text-xs font-extrabold text-[#4f2df2]">Select</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function QualificationRulesStep({
  allDepartmentsSelected,
  departments,
  departmentsError,
  departmentsLoading,
  eligibleDepartmentIds,
  minimumAmountInput,
  minimumTransactionCents,
  requiredTransactions,
  requiredTransactionsInput,
  storeWide,
  styles,
  onMinimumAmountChange,
  onRequiredTransactionsChange,
  onRetryDepartments,
  onStoreWideChange,
  onToggleDepartment,
}: {
  allDepartmentsSelected: boolean;
  departments: Department[];
  departmentsError: boolean;
  departmentsLoading: boolean;
  eligibleDepartmentIds: string[];
  minimumAmountInput: string;
  minimumTransactionCents: number | null;
  requiredTransactions: number | null;
  requiredTransactionsInput: string;
  storeWide: boolean;
  styles: ThemeClasses;
  onMinimumAmountChange: (value: string) => void;
  onRequiredTransactionsChange: (value: string) => void;
  onRetryDepartments: () => void;
  onStoreWideChange: (checked: boolean) => void;
  onToggleDepartment: (departmentId: string) => void;
}) {
  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-normal">Qualification Rules</h2>
        <p className={`mt-2 text-sm font-semibold leading-6 ${styles.muted}`}>Define when a transaction counts as one punch.</p>
      </div>
      <section className={`rounded-[8px] border p-5 ${styles.nested}`}>
        <h3 className="text-base font-extrabold">Required Transactions</h3>
        <label className="mt-4 block max-w-sm text-sm font-bold">
          Number of qualifying transactions required
          <input type="number" min="1" step="1" value={requiredTransactionsInput} onChange={(event) => onRequiredTransactionsChange(event.target.value)} className={`mt-2 h-11 w-full rounded-[8px] border px-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`} />
        </label>
        {requiredTransactions ? <p className={`mt-3 text-sm font-semibold ${styles.muted}`}>Customers will receive this reward after {requiredTransactions} qualifying transactions.</p> : <p className="mt-3 text-sm font-bold text-red-500">Enter a positive whole number.</p>}
      </section>
      <section className={`rounded-[8px] border p-5 ${styles.nested}`}>
        <h3 className="text-base font-extrabold">Minimum Transaction Amount</h3>
        <label className="mt-4 block max-w-sm text-sm font-bold">
          Minimum qualifying transaction amount
          <span className="mt-2 flex items-center gap-2">
            <span className="text-sm font-extrabold">$</span>
            <input inputMode="decimal" value={minimumAmountInput} onChange={(event) => onMinimumAmountChange(event.target.value)} className={`h-11 w-full rounded-[8px] border px-3 text-sm font-bold outline-none transition focus:ring-4 focus:ring-[#7c5cff]/20 ${styles.input}`} />
          </span>
        </label>
        {minimumTransactionCents === null ? <p className="mt-3 text-sm font-bold text-red-500">Enter a valid dollar amount.</p> : <p className={`mt-3 text-sm font-semibold ${styles.muted}`}>{minimumTransactionCents === 0 ? "There is no minimum dollar requirement." : `A transaction must meet or exceed ${formatCurrency(minimumTransactionCents)} to count as one punch.`}</p>}
      </section>
      <section className={`rounded-[8px] border p-5 ${styles.nested}`}>
        <h3 className="text-base font-extrabold">Eligible Departments</h3>
        <label className={`mt-4 flex items-center gap-3 rounded-[8px] border p-3 text-sm font-bold ${styles.panel}`}>
          <input type="checkbox" checked={storeWide || allDepartmentsSelected} onChange={(event) => onStoreWideChange(event.target.checked)} className="size-4 accent-[#4f2df2]" />
          Select All / Store Wide
        </label>
        {departmentsLoading ? <p className="mt-4 text-sm font-bold"><Loader2 className="mr-2 inline size-4 animate-spin" aria-hidden="true" />Loading departments...</p> : null}
        {departmentsError ? (
          <div className="mt-4">
            <p className="text-sm font-bold text-red-500">Unable to load departments.</p>
            <button type="button" onClick={onRetryDepartments} className="mt-3 h-10 rounded-[7px] bg-[#4f2df2] px-4 text-sm font-bold text-white">Retry</button>
          </div>
        ) : null}
        {!departmentsLoading && !departmentsError ? (
          <div className="mt-4 grid max-h-[320px] gap-2 overflow-auto md:grid-cols-2 xl:grid-cols-3">
            {departments.map((department) => (
              <label key={department.id} className={`flex items-center gap-3 rounded-[8px] border p-3 text-sm font-bold ${styles.panel}`}>
                <input type="checkbox" checked={eligibleDepartmentIds.includes(department.id)} onChange={() => onToggleDepartment(department.id)} className="size-4 accent-[#4f2df2]" />
                <span>{department.posDepartmentNumber} - {department.name}</span>
              </label>
            ))}
            {!departments.length ? <p className={`text-sm font-semibold ${styles.muted}`}>No active departments are configured for this store.</p> : null}
          </div>
        ) : null}
        {!storeWide && eligibleDepartmentIds.length === 0 ? <p className="mt-3 text-sm font-bold text-red-500">Select at least one department or use Store Wide.</p> : null}
      </section>
    </div>
  );
}

function ReviewState({
  configuration,
  selectedDepartments,
  selectedFreeProduct,
  styles,
  saveError,
  saveMessage,
}: {
  configuration: PunchCardProgramConfiguration;
  selectedDepartments: Department[];
  selectedFreeProduct: PriceBookProduct | null;
  styles: ThemeClasses;
  saveError: string;
  saveMessage: string;
}) {
  return (
    <div className={`mt-7 rounded-[8px] border p-5 ${styles.nested}`}>
      <h2 className="text-base font-extrabold tracking-normal">Review Punch Card Program</h2>
      <dl className="mt-4 grid gap-3 text-sm font-semibold sm:grid-cols-2">
        <SummaryField label="Program Name" value={configuration.name} mutedClass={styles.muted} />
        <SummaryField label="Reward Type" value={configuration.rewardType === "PERCENTAGE_DISCOUNT" ? "Percentage Discount" : "Free Product"} mutedClass={styles.muted} />
        <SummaryField label="Reward" value={configuration.rewardType === "PERCENTAGE_DISCOUNT" ? `${configuration.discountPercentage}% discount` : `${selectedFreeProduct?.name ?? "Selected product"}${selectedFreeProduct ? `, Item #${selectedFreeProduct.productNumber}` : ""}`} mutedClass={styles.muted} />
        <SummaryField label="Required Transactions" value={String(configuration.requiredTransactions)} mutedClass={styles.muted} />
        <SummaryField label="Minimum Transaction Amount" value={formatCurrency(configuration.minimumTransactionCents)} mutedClass={styles.muted} />
        <SummaryField label="Department Scope" value={configuration.storeWide ? "Store Wide" : `${configuration.eligibleDepartmentIds.length} selected departments`} mutedClass={styles.muted} />
      </dl>
      {!configuration.storeWide && selectedDepartments.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {selectedDepartments.map((department) => (
            <span key={department.id} className={`rounded-[7px] border px-3 py-1 text-xs font-extrabold ${styles.input}`}>{department.posDepartmentNumber} - {department.name}</span>
          ))}
        </div>
      ) : null}
      <p className={`mt-4 text-sm font-semibold leading-6 ${styles.muted}`}>Review the configuration, then save it for this store.</p>
      {saveMessage ? <p className="mt-4 text-sm font-bold text-emerald-500">{saveMessage}</p> : null}
      {saveError ? <p className="mt-4 text-sm font-bold text-red-500">{saveError}</p> : null}
    </div>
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
