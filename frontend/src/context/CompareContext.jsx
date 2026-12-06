import { createContext, useContext, useState } from 'react';

const CompareContext = createContext(null);
const COMPARE_STORAGE_KEY = 'ecobasket_compare_ids';

export const CompareProvider = ({ children }) => {
  const [compareIds, setCompareIds] = useState(() => {
    const saved = localStorage.getItem(COMPARE_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  const persist = (nextIds) => {
    setCompareIds(nextIds);
    localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(nextIds));
  };

  const toggleCompare = (productId) => {
    if (compareIds.includes(productId)) {
      persist(compareIds.filter((id) => id !== productId));
      return { added: false, limitReached: false };
    }
    if (compareIds.length >= 4) {
      return { added: false, limitReached: true };
    }
    persist([...compareIds, productId]);
    return { added: true, limitReached: false };
  };

  const setCompareList = (ids) => {
    const unique = [...new Set(ids)].slice(0, 4);
    persist(unique);
  };

  const removeCompareId = (productId) => {
    persist(compareIds.filter((id) => id !== productId));
  };

  const clearCompare = () => {
    persist([]);
  };

  return (
    <CompareContext.Provider
      value={{
        compareIds,
        isInCompare: (id) => compareIds.includes(id),
        toggleCompare,
        setCompareList,
        removeCompareId,
        clearCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export const useCompare = () => {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used within CompareProvider');
  return ctx;
};
