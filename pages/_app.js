import 'bootstrap/dist/css/bootstrap.css'
import localFont from "next/font/local";
import Head from "next/head";

import '../styles/global.css';

// One bundled font on every machine: the chart label layout is tuned to its metrics.
const roboto = localFont({ src: '../styles/fonts/roboto-latin-wght-normal.woff2', weight: '100 900' })

export default function App({ Component, pageProps }) {
  return (
    <>
      {/* `html:root` outranks Bootstrap's own `:root` value whatever order the stylesheets load in. */}
      <style jsx global>{`
        html:root {
          --bs-font-sans-serif: ${roboto.style.fontFamily}, sans-serif;
        }
      `}</style>
      <Head>
        <link rel="shortcut icon" href="/images/favicon.ico" />
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
      </Head>

      <Component {...pageProps} />
    </>
  );
}
