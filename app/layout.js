import './globals.css';

export const metadata = {
  title: { default: 'LD Boutique – Kurtis, Dresses & Indo-Western Wear | Vadodara', template: '%s | LD Boutique' },
  description: 'Shop readymade kurtis, kurta sets, dresses, tops and Indo-western wear from LD Boutique, Vadodara. Sizes XS–3XL. Order on WhatsApp.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Jost:wght@300;400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
