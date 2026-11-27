import '../../styles/globals.css';

export const metadata = {
  title: 'Lucky Wingo — Colour Prediction & Dice Rounds',
  description:
    'Play Win Go colour prediction and dice rounds with virtual coins. Registration, wallet, invite rewards and an admin panel.',
  icons: { icon: '/favicon.ico' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#04140c',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
