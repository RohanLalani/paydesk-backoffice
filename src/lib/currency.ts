export const formatUSD = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "USD",
}).format;
