"use client";

import { useEffect, useState } from "react";
import { FormSelect } from "@/src/components/ui/FormSelect";
import { saveSelectedStore } from "@/src/context/StoreContext";
import { Loader2 } from "lucide-react";
import { BackOfficeShell, type BackOfficeShellContext } from "@/src/components/layout/BackOfficeShell";
import { PayDeskSwitch } from "@/src/components/ui/Switch";
import { STORE_CAPABILITIES_UPDATED_EVENT } from "@/src/features/stores/capabilities";
import { updateStore, updateStoreFeatures } from "@/src/features/stores/api";

function StoreSettingsForm({ selectedStore, capabilities }: BackOfficeShellContext) {
  const [name, setName] = useState(selectedStore.name);
  const [address, setAddress] = useState(selectedStore.address ?? "");
  const [timeZone, setTimeZone] = useState(selectedStore.timeZone ?? "UTC");
  const [lottery, setLottery] = useState(capabilities.lottery.available);
  const [recipeSuite, setRecipeSuite] = useState(capabilities.recipeSuite.available);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      setName(selectedStore.name);
      setTimeZone(selectedStore.timeZone ?? "UTC");
      setAddress(selectedStore.address ?? "");
    });
  }, [selectedStore]);

  useEffect(() => {
    queueMicrotask(() => {
      setLottery(capabilities.lottery.available);
      setRecipeSuite(capabilities.recipeSuite.available);
    });
  }, [capabilities]);

  async function handleSave() {
    setIsSaving(true);
    setMessage("");
    setError("");

    try {
      const updated = await updateStore(selectedStore.id, {
        timeZone,
        name: name.trim(),
        address: address.trim() || null,
      });
      saveSelectedStore({ ...selectedStore, ...updated });
      await updateStoreFeatures(selectedStore.id, {
        lottery,
        recipeSuite,
      });
      window.dispatchEvent(new Event(STORE_CAPABILITIES_UPDATED_EVENT));
      setMessage("Store settings saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save store settings.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="settings-page">
      <h1 className="font-bold">General</h1>
      <section className="settings-section">
        <div>
          <h2>Store information</h2>
          <p>Update the name and address shown for this location.</p>
        </div>
        <div className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-semibold">
            Store name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-10 w-full max-w-sm rounded-md border border-line bg-control px-3 font-normal"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            Address
            <input
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="h-10 w-full rounded-md border border-line bg-control px-3 font-normal"
            />
          </label>
          <FormSelect label="Reporting time zone" value={timeZone} onChange={(event) => setTimeZone(event.target.value)}
            selectClassName="border-line bg-control" className="max-w-sm">
            {Array.from(new Set(["UTC", ...(Intl.supportedValuesOf?.("timeZone") ?? []), timeZone])).map((zone) => (
              <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>
            ))}
          </FormSelect>
        </div>
      </section>

      <section className="settings-section">
        <div>
          <h2>Included features</h2>
          <p>Choose which tools are available at this store. Both are included at no extra charge.</p>
        </div>
        <div className="setting-rows">
          <PayDeskSwitch
            label="Lottery"
            helper="Show the Lottery workspace for this store."
            checked={lottery}
            onChange={setLottery}
          />
          <PayDeskSwitch
            label="Recipe Suite"
            helper="Show the recipe management workspace."
            checked={recipeSuite}
            onChange={setRecipeSuite}
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-4 border-t border-line pt-5">
        {message && <p role="status" className="text-sm text-accent">{message}</p>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || !name.trim()}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover disabled:opacity-60"
        >
          {isSaving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Save settings
        </button>
      </div>
    </div>
  );
}

export default function StoreSettingsPage() {
  return (
    <BackOfficeShell activeItem="storeSettings" requiredPermission="edit_store">
      {(context) => <StoreSettingsForm {...context} />}
    </BackOfficeShell>
  );
}
