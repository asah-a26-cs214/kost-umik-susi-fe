import { useCallback, useMemo, useState } from 'react';
import { HeadMetaContext } from '../utils/headMetaContext';

export default function HeadMetaProvider({ children }) {
  const [noIndexCount, setNoIndexCount] = useState(0);

  const registerNoIndex = useCallback(() => {
    setNoIndexCount((count) => count + 1);
    return () => {
      setNoIndexCount((count) => Math.max(0, count - 1));
    };
  }, []);

  const value = useMemo(
    () => ({
      noindex: noIndexCount > 0,
      registerNoIndex,
    }),
    [noIndexCount, registerNoIndex],
  );

  return <HeadMetaContext.Provider value={value}>{children}</HeadMetaContext.Provider>;
}
