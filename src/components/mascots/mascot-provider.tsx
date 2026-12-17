"use client";

import * as React from "react";
import {
  DEFAULT_BEANS_VARIANT,
  DEFAULT_SPIRIT_VARIANT,
  getBeansVariant,
  getSpiritVariant,
  type BeansVariantId,
  type SpiritVariantId
} from "@/lib/mascots/variants";

const STORAGE_BEANS = "kollite-beans-variant";
const STORAGE_SPIRIT = "kollite-spirit-variant";

interface MascotContextValue {
  beansVariant: BeansVariantId;
  spiritVariant: SpiritVariantId;
  setBeansVariant: (id: BeansVariantId) => void;
  setSpiritVariant: (id: SpiritVariantId) => void;
  resetDefaults: () => void;
}

const MascotContext = React.createContext<MascotContextValue>({
  beansVariant: DEFAULT_BEANS_VARIANT,
  spiritVariant: DEFAULT_SPIRIT_VARIANT,
  setBeansVariant: () => {},
  setSpiritVariant: () => {},
  resetDefaults: () => {}
});

export function MascotProvider({ children }: { children: React.ReactNode }) {
  const [beansVariant, setBeansState] = React.useState<BeansVariantId>(DEFAULT_BEANS_VARIANT);
  const [spiritVariant, setSpiritState] = React.useState<SpiritVariantId>(DEFAULT_SPIRIT_VARIANT);

  React.useEffect(() => {
    const localBeans = window.localStorage.getItem(STORAGE_BEANS) as BeansVariantId | null;
    const localSpirit = window.localStorage.getItem(STORAGE_SPIRIT) as SpiritVariantId | null;
    if (localBeans) setBeansState(getBeansVariant(localBeans).id);
    if (localSpirit) setSpiritState(getSpiritVariant(localSpirit).id);

    fetch("/api/preferences")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { beans_color_variant?: string; spirit_color_variant?: string; persisted?: boolean } | null) => {
        if (!data || !data.persisted) return;
        const b = getBeansVariant(data.beans_color_variant).id;
        const s = getSpiritVariant(data.spirit_color_variant).id;
        setBeansState(b);
        setSpiritState(s);
        window.localStorage.setItem(STORAGE_BEANS, b);
        window.localStorage.setItem(STORAGE_SPIRIT, s);
      })
      .catch(() => {});
  }, []);

  const persistRemote = React.useCallback(
    (patch: { beans_color_variant?: BeansVariantId; spirit_color_variant?: SpiritVariantId }) => {
      fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      }).catch(() => {});
    },
    []
  );

  const setBeansVariant = React.useCallback(
    (id: BeansVariantId) => {
      const valid = getBeansVariant(id).id;
      setBeansState(valid);
      window.localStorage.setItem(STORAGE_BEANS, valid);
      persistRemote({ beans_color_variant: valid });
    },
    [persistRemote]
  );

  const setSpiritVariant = React.useCallback(
    (id: SpiritVariantId) => {
      const valid = getSpiritVariant(id).id;
      setSpiritState(valid);
      window.localStorage.setItem(STORAGE_SPIRIT, valid);
      persistRemote({ spirit_color_variant: valid });
    },
    [persistRemote]
  );

  const resetDefaults = React.useCallback(() => {
    setBeansState(DEFAULT_BEANS_VARIANT);
    setSpiritState(DEFAULT_SPIRIT_VARIANT);
    window.localStorage.setItem(STORAGE_BEANS, DEFAULT_BEANS_VARIANT);
    window.localStorage.setItem(STORAGE_SPIRIT, DEFAULT_SPIRIT_VARIANT);
    persistRemote({
      beans_color_variant: DEFAULT_BEANS_VARIANT,
      spirit_color_variant: DEFAULT_SPIRIT_VARIANT
    });
  }, [persistRemote]);

  const value = React.useMemo(
    () => ({ beansVariant, spiritVariant, setBeansVariant, setSpiritVariant, resetDefaults }),
    [beansVariant, spiritVariant, setBeansVariant, setSpiritVariant, resetDefaults]
  );

  return <MascotContext.Provider value={value}>{children}</MascotContext.Provider>;
}

export function useMascots() {
  return React.useContext(MascotContext);
}

export function BeansMascot({ size = 44, className }: { size?: number; className?: string }) {
  const { beansVariant } = useMascots();
  const variant = getBeansVariant(beansVariant);
  return (
    <img
      src={variant.image}
      alt={`Beans (${variant.label})`}
      width={size}
      height={size}
      className={className}
    />
  );
}

export function SpiritMascot({ size = 44, className }: { size?: number; className?: string }) {
  const { spiritVariant } = useMascots();
  const variant = getSpiritVariant(spiritVariant);
  return (
    <img
      src={variant.image}
      alt={`Spirit (${variant.label})`}
      width={size}
      height={size}
      className={className}
    />
  );
}
