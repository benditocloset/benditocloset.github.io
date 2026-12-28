// Dados de envio e devolução para o Google (shippingDetails e hasMerchantReturnPolicy)
const UE = ["ES","FR","IT","DE","NL","BE","LU","IE","AT","DK","SE","FI","PL","CZ","SK","SI","HR","HU","RO","BG","GR","CY","MT","EE","LV","LT","CH","NO","GB"];
const PAISES = ["PT", ...UE];
const tempo = (min, max) => ({ "@type": "ShippingDeliveryTime",
  handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 2, unitCode: "DAY" },
  transitTime: { "@type": "QuantitativeValue", minValue: min, maxValue: max, unitCode: "DAY" } });
const ENVIO = [
  { "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: 9, currency: "EUR" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "PT" }, deliveryTime: tempo(1, 3) },
  { "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: 18, currency: "EUR" },
    shippingDestination: UE.map(c => ({ "@type": "DefinedRegion", addressCountry: c })), deliveryTime: tempo(3, 8) }
];
const DEVOLUCAO = { "@type": "MerchantReturnPolicy", applicableCountry: PAISES,
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 14,
  returnMethod: "https://schema.org/ReturnByMail", returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  merchantReturnLink: "https://benditocloset.pt/#devolucoes" };
module.exports = { ENVIO, DEVOLUCAO };
