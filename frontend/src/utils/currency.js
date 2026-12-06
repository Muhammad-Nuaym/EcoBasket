export const FREE_SHIPPING_THRESHOLD = 999;
export const SHIPPING_FEE = 49;

export const formatINR = (amount) => {
  const num = Number(amount || 0);
  return (
    '₹' +
    num.toLocaleString('en-IN', {
      minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
};
