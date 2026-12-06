import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'medicare_pharmacy_cart';

function readStoredCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return { items: [], prescriptionId: null };
    const parsed = JSON.parse(raw);
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      prescriptionId: parsed.prescriptionId || null,
    };
  } catch {
    return { items: [], prescriptionId: null };
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => readStoredCart());

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const addItem = useCallback((medicine, qtyToAdd = 1) => {
    setCart((prev) => {
      const existing = prev.items.find((i) => i.medicineId === medicine.id);
      if (existing) {
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.medicineId === medicine.id
              ? {
                  ...i,
                  qty: Math.min(medicine.stock, i.qty + qtyToAdd),
                  stock: medicine.stock,
                  price: medicine.price,
                }
              : i
          ),
        };
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            medicineId: medicine.id,
            name: medicine.name,
            category: medicine.category,
            price: Number(medicine.price),
            stock: medicine.stock,
            qty: Math.min(medicine.stock, Math.max(1, qtyToAdd)),
          },
        ],
      };
    });
  }, []);

  const loadFromPrescription = useCallback((prescription) => {
    const orderable = [];
    const skipped = [];

    for (const item of prescription.items || []) {
      if (!item.isActive || item.expired || item.stock <= 0) {
        skipped.push(item.medicineName);
        continue;
      }
      orderable.push({
        medicineId: item.medicineId,
        name: item.medicineName,
        category: item.category,
        price: Number(item.unitPrice),
        stock: item.stock,
        qty: Math.min(item.stock, Math.max(1, item.quantity)),
      });
    }

    if (orderable.length > 0) {
      setCart({
        items: orderable,
        prescriptionId: prescription.id,
      });
    }

    return { addedCount: orderable.length, skipped };
  }, []);

  const updateQty = useCallback((medicineId, nextQty) => {
    setCart((prev) => {
      if (nextQty <= 0) {
        return {
          ...prev,
          items: prev.items.filter((i) => i.medicineId !== medicineId),
        };
      }
      return {
        ...prev,
        items: prev.items.map((i) =>
          i.medicineId === medicineId
            ? { ...i, qty: Math.min(i.stock || nextQty, nextQty) }
            : i
        ),
      };
    });
  }, []);

  const removeItem = useCallback((medicineId) => {
    setCart((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.medicineId !== medicineId),
    }));
  }, []);

  const clearPrescriptionLink = useCallback(() => {
    setCart((prev) => ({ ...prev, prescriptionId: null }));
  }, []);

  const clearCart = useCallback(() => {
    setCart({ items: [], prescriptionId: null });
  }, []);

  const totalAmount = useMemo(
    () =>
      cart.items.reduce(
        (sum, item) => sum + Number(item.price) * Number(item.qty),
        0
      ),
    [cart.items]
  );

  const totalItems = useMemo(
    () => cart.items.reduce((sum, item) => sum + Number(item.qty), 0),
    [cart.items]
  );

  const value = useMemo(
    () => ({
      items: cart.items,
      prescriptionId: cart.prescriptionId,
      totalAmount,
      totalItems,
      addItem,
      loadFromPrescription,
      updateQty,
      removeItem,
      clearPrescriptionLink,
      clearCart,
    }),
    [
      cart,
      totalAmount,
      totalItems,
      addItem,
      loadFromPrescription,
      updateQty,
      removeItem,
      clearPrescriptionLink,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
