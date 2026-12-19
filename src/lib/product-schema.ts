// Shared, truthful Offer extras for Product JSON-LD (books + crochet).
//
// Refund Policy (Store.tsx): instant digital PDF downloads — sales are
// generally final once downloaded, but if a file will not open, is damaged,
// or is not as described, the customer can email within 14 days of purchase
// for a fix or a full refund. Encoded as a finite 14-day return window;
// no physical return shipping exists for a digital file, so no return
// method/fees are claimed.
//
// Delivery: instant PDF download after checkout — no shipping charge and
// no handling/transit delay.
export const merchantReturnPolicy = {
  "@type": "MerchantReturnPolicy",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 14,
  returnFees: "https://schema.org/FreeReturn",
} as const;

export const digitalShippingDetails = {
  "@type": "OfferShippingDetails",
  shippingRate: {
    "@type": "MonetaryAmount",
    value: 0,
    currency: "USD",
  },
  deliveryTime: {
    "@type": "ShippingDeliveryTime",
    handlingTime: {
      "@type": "QuantitativeValue",
      minValue: 0,
      maxValue: 0,
      unitCode: "DAY",
    },
    transitTime: {
      "@type": "QuantitativeValue",
      minValue: 0,
      maxValue: 0,
      unitCode: "DAY",
    },
  },
} as const;
