import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartAPI } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'ecobasket_guest_cart';

const calculateGuestCart = (items) => {
  let subtotal = 0;
  let itemCount = 0;
  const formatted = items.map((entry) => {
    const lineTotal = Number((entry.product.price * entry.quantity).toFixed(2));
    subtotal += lineTotal;
    itemCount += entry.quantity;
    return { ...entry, lineTotal };
  });
  return {
    items: formatted,
    subtotal: Number(subtotal.toFixed(2)),
    itemCount,
  };
};

export const CartProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0, itemCount: 0 });
  const [cartLoading, setCartLoading] = useState(false);

  const loadCart = useCallback(async () => {
    if (isAuthenticated) {
      setCartLoading(true);
      try {
        // Sync any guest items added before signing in
        const guestRaw = localStorage.getItem(GUEST_CART_KEY);
        if (guestRaw) {
          const guestItems = JSON.parse(guestRaw);
          for (const gItem of guestItems) {
            try {
              await cartAPI.add(gItem.product._id, gItem.quantity);
            } catch {
              // Ignore out-of-stock or unavailable items during merge
            }
          }
          localStorage.removeItem(GUEST_CART_KEY);
        }

        const res = await cartAPI.get();
        setCart(res.data.data);
      } catch {
        setCart({ items: [], subtotal: 0, itemCount: 0 });
      } finally {
        setCartLoading(false);
      }
    } else {
      const guestRaw = localStorage.getItem(GUEST_CART_KEY);
      const parsed = guestRaw ? JSON.parse(guestRaw) : [];
      setCart(calculateGuestCart(parsed));
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const addToCart = async (product, quantity = 1) => {
    if (isAuthenticated) {
      const res = await cartAPI.add(product._id, quantity);
      setCart(res.data.data);
      return res.data;
    }

    const guestRaw = localStorage.getItem(GUEST_CART_KEY);
    const items = guestRaw ? JSON.parse(guestRaw) : [];
    const existingIndex = items.findIndex((i) => i.product._id === product._id);

    if (existingIndex > -1) {
      const nextQty = items[existingIndex].quantity + quantity;
      if (nextQty > product.stock) {
        throw new Error(`Only ${product.stock} unit(s) available in stock.`);
      }
      items[existingIndex].quantity = nextQty;
    } else {
      if (quantity > product.stock) {
        throw new Error(`Only ${product.stock} unit(s) available in stock.`);
      }
      items.push({ product, quantity });
    }

    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    setCart(calculateGuestCart(items));
    return { message: `${product.name} added to cart.` };
  };

  const updateQuantity = async (productId, quantity) => {
    if (isAuthenticated) {
      const res = await cartAPI.update(productId, quantity);
      setCart(res.data.data);
      return;
    }

    const guestRaw = localStorage.getItem(GUEST_CART_KEY);
    let items = guestRaw ? JSON.parse(guestRaw) : [];
    if (quantity <= 0) {
      items = items.filter((i) => i.product._id !== productId);
    } else {
      items = items.map((i) =>
        i.product._id === productId ? { ...i, quantity } : i
      );
    }
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    setCart(calculateGuestCart(items));
  };

  const removeItem = async (productId) => {
    if (isAuthenticated) {
      const res = await cartAPI.remove(productId);
      setCart(res.data.data);
      return;
    }

    const guestRaw = localStorage.getItem(GUEST_CART_KEY);
    const items = (guestRaw ? JSON.parse(guestRaw) : []).filter(
      (i) => i.product._id !== productId
    );
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    setCart(calculateGuestCart(items));
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      await cartAPI.clear();
    } else {
      localStorage.removeItem(GUEST_CART_KEY);
    }
    setCart({ items: [], subtotal: 0, itemCount: 0 });
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart: loadCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
