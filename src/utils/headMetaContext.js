import { createContext, useContext, useEffect } from 'react';

export const HeadMetaContext = createContext({
  noindex: false,
  registerNoIndex: () => () => {},
});

export function useHeadMeta() {
  return useContext(HeadMetaContext);
}

export function useNoIndex(active = true) {
  const { registerNoIndex } = useContext(HeadMetaContext);
  useEffect(() => {
    if (!active) return undefined;
    return registerNoIndex();
  }, [active, registerNoIndex]);
}
