import './globals.css'

export const metadata = {
  title: 'Game Signal - Early Discovery Platform',
  description: 'Discover rising games before they blow up',
}

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  )
}
