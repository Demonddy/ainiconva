export type DonationNetworkId = "solana" | "polygon" | "tron";

export type DonationNetwork = {
  id: DonationNetworkId;
  name: string;
  shortName: string;
  accepts: string;
  warning: string;
  address: string;
  qrSrc: string;
  qrAlt: string;
};

export const DONATION_NETWORKS: DonationNetwork[] = [
  {
    id: "solana",
    name: "Solana Network",
    shortName: "Solana",
    accepts: "USDT or USDC",
    warning: "Send only USDT or USDC on Solana. Any other network will lose the funds.",
    address: "EeNvjJVoLTSjmRuCzGuEXHJ85qCeoDGhAoHXGYveNgRh",
    qrSrc: "/donate/solana.png",
    qrAlt: "Solana USDT or USDC receive QR code",
  },
  {
    id: "polygon",
    name: "Polygon Network",
    shortName: "Polygon",
    accepts: "USDT or USDC",
    warning: "Send only USDT or USDC on Polygon. Any other network will lose the funds.",
    address: "0x0E60bc5756444685Ba5Dfa57e997375f5e7E7114",
    qrSrc: "/donate/polygon.png",
    qrAlt: "Polygon USDT or USDC receive QR code",
  },
  {
    id: "tron",
    name: "TRON Network (TRC-20)",
    shortName: "TRON",
    accepts: "USDT Only",
    warning: "Send only USDT (TRC-20) on TRON. Do not send USDC or tokens from another chain.",
    address: "TQzg6sj4PFNLp1K9f3vGkQPd7mci6kepzQ",
    qrSrc: "/donate/tron.png",
    qrAlt: "TRON USDT TRC-20 receive QR code",
  },
];

export function getDonationNetwork(id: DonationNetworkId | null) {
  return DONATION_NETWORKS.find((network) => network.id === id) ?? null;
}
